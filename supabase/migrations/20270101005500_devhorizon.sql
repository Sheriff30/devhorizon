-- DevHorizon, in its own schema: the Supabase project is shared by the portfolio's apps.
create schema if not exists devhorizon;
grant usage on schema devhorizon to anon, authenticated, service_role;

create table devhorizon.speakers (
  slug text primary key,
  position smallint not null unique,
  name_en text not null,
  name_ar text not null,
  role_en text not null,
  role_ar text not null,
  company text not null,
  bio_en text not null,
  bio_ar text not null,
  is_featured boolean not null default false
);

create table devhorizon.talks (
  slug text primary key,
  speaker text not null references devhorizon.speakers,
  day smallint not null check (day between 1 and 3),
  track text not null check (track in ('keynote', 'frontend', 'performance', 'accessibility', 'tooling')),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  room text not null,
  title_en text not null,
  title_ar text not null,
  description_en text not null,
  description_ar text not null,
  is_highlight boolean not null default false
);
create index talks_speaker on devhorizon.talks (speaker);

-- The talks somebody wants to see.
create table devhorizon.stars (
  user_id uuid not null references auth.users on delete cascade,
  talk text not null references devhorizon.talks on delete cascade,
  primary key (user_id, talk)
);
create index stars_talk on devhorizon.stars (talk);

create table devhorizon.tickets (
  number integer primary key,
  -- What the barcode says, and its page's address.
  code text not null unique check (code ~ '^DH[0-9A-Z]{8}$'),
  user_id uuid not null unique references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 32),
  role text not null check (char_length(role) between 1 and 40),
  created_at timestamptz not null default now()
);

create table devhorizon.questions (
  id uuid primary key default gen_random_uuid(),
  talk text not null references devhorizon.talks on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  body text not null check (char_length(body) between 1 and 400),
  at timestamptz not null default now()
);
create index questions_talk on devhorizon.questions (talk);
create index questions_person on devhorizon.questions (user_id, at desc);

create table devhorizon.votes (
  question uuid not null references devhorizon.questions on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  primary key (question, user_id)
);
create index votes_person on devhorizon.votes (user_id);

alter table devhorizon.speakers enable row level security;
alter table devhorizon.talks enable row level security;
alter table devhorizon.stars enable row level security;
alter table devhorizon.tickets enable row level security;
alter table devhorizon.questions enable row level security;
alter table devhorizon.votes enable row level security;
create policy "everyone reads" on devhorizon.speakers for select to anon, authenticated using (true);
create policy "everyone reads" on devhorizon.talks for select to anon, authenticated using (true);
create policy "own stars" on devhorizon.stars for select to authenticated using (user_id = (select auth.uid()));
create policy "own ticket" on devhorizon.tickets for select to authenticated using (user_id = (select auth.uid()));
grant select on devhorizon.speakers, devhorizon.talks to anon, authenticated;
grant select on devhorizon.stars, devhorizon.tickets to authenticated;
-- Everything is changed through the functions.

create function devhorizon.star(p_talk text) returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from devhorizon.stars where user_id = (select auth.uid()) and talk = p_talk;
  if not found then insert into devhorizon.stars (user_id, talk) values ((select auth.uid()), p_talk) on conflict do nothing; end if;
end $$;

create function devhorizon.tickets_left() returns integer language sql stable security definer set search_path = '' as $$
  select 1200 - count(*)::integer from devhorizon.tickets
$$;

-- One for each person. Asking again changes what it says, not its number.
create function devhorizon.claim(p_name text, p_role text) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_code text;
  v_number integer;
begin
  if v_user is null then raise exception 'signed out' using errcode = '42501'; end if;
  update devhorizon.tickets set name = btrim(p_name), role = btrim(p_role) where user_id = v_user returning code into v_code;
  if found then return v_code; end if;
  -- One at a time: the numbers have no holes, and the last ticket goes to one person.
  perform pg_advisory_xact_lock(hashtextextended('devhorizon.tickets', 0));
  select coalesce(max(number), 0) + 1 into v_number from devhorizon.tickets;
  if v_number > 1200 then raise exception 'full' using errcode = 'P0001'; end if;
  v_code := 'DH' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into devhorizon.tickets (number, code, user_id, name, role) values (v_number, v_code, v_user, btrim(p_name), btrim(p_role));
  return v_code;
end $$;

-- A ticket, for whoever has its code.
create function devhorizon.ticket(p_code text) returns table (number integer, code text, name text, role text) language sql stable security definer set search_path = '' as $$
  select t.number, t.code, t.name, t.role from devhorizon.tickets t where t.code = p_code
$$;

create function devhorizon.questions_of(p_talk text) returns table (id uuid, name text, body text, votes bigint, is_voted boolean, is_mine boolean) language sql stable security definer set search_path = '' as $$
  select x.id, x.name, x.body, count(v.user_id), coalesce(bool_or(v.user_id = (select auth.uid())), false), x.user_id is not distinct from (select auth.uid())
  from devhorizon.questions x left join devhorizon.votes v on v.question = x.id
  where x.talk = p_talk group by x.id order by count(v.user_id) desc, x.at limit 100
$$;

create function devhorizon.ask(p_talk text, p_name text, p_body text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_id uuid;
begin
  if v_user is null then raise exception 'signed out' using errcode = '42501'; end if;
  if (select count(*) from devhorizon.questions where user_id = v_user and at > now() - interval '10 minutes') >= 3 then raise exception 'too many' using errcode = 'P0001'; end if;
  insert into devhorizon.questions (talk, user_id, name, body) values (p_talk, v_user, btrim(p_name), btrim(p_body)) returning id into v_id;
  -- Whoever asks wants to know.
  insert into devhorizon.votes (question, user_id) values (v_id, v_user);
end $$;

create function devhorizon.vote(p_question uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from devhorizon.votes where question = p_question and user_id = (select auth.uid());
  if not found then insert into devhorizon.votes (question, user_id) values (p_question, (select auth.uid())) on conflict do nothing; end if;
end $$;

create function devhorizon.unask(p_question uuid) returns void language sql security definer set search_path = '' as $$
  delete from devhorizon.questions where id = p_question and user_id = (select auth.uid())
$$;

revoke execute on all functions in schema devhorizon from public;
grant execute on function devhorizon.tickets_left, devhorizon.ticket, devhorizon.questions_of to anon, authenticated;
grant execute on function devhorizon.star, devhorizon.claim, devhorizon.ask, devhorizon.vote, devhorizon.unask to authenticated;

insert into devhorizon.speakers (slug, position, name_en, name_ar, role_en, role_ar, company, bio_en, bio_ar, is_featured) values
  ('elias-vasquez', 1, 'Elias Vasquez', 'إلياس فاسكيز', 'Principal Frontend Engineer', 'كبير مهندسي الواجهات', 'Bytecraft', 'Elias has spent the last decade pushing the boundaries of in-browser development environments. He led the browser-native IDE initiative at Bytecraft and is a frequent contributor to the TC39 process. His work focuses on making the web platform a first-class development target.', 'بقاله عشر سنين بيوسّع حدود بيئات التطوير اللي جوه المتصفح. قاد مشروع بيئة التطوير الكاملة في Bytecraft، وبيشارك باستمرار في تطوير لغة جافاسكريبت نفسها.', true),
  ('arjun-patel', 2, 'Arjun Patel', 'أرجون باتيل', 'Web Performance Lead', 'قائد أداء الويب', 'Edgevane', 'Arjun specializes in edge computing and CDN optimization, having helped some of the world’s largest sites achieve sub-second load times. Before Edgevane, he built performance monitoring tools at a leading observability startup. He co-authored the Web Performance Working Group’s guidelines on loading best practices.', 'متخصص في الحوسبة القريبة من المستخدم وشبكات التوزيع، وساعد مواقع من أكبر مواقع العالم تفتح في أقل من ثانية.', false),
  ('naoki-tanaka', 3, 'Naoki Tanaka', 'ناوكي تاناكا', 'Accessibility Engineering Lead', 'قائد هندسة الوصول', 'Axion', 'Naoki leads the accessibility engineering team behind Axion’s open-source component library. He’s a W3C ARIA Working Group participant and has been instrumental in shaping the ARIA Authoring Practices Guide. He frequently consults with assistive technology vendors to bridge the gap between spec and implementation.', 'بيقود فريق الوصول اللي ورا مكتبة المكونات المفتوحة في Axion، وعضو في مجموعة ARIA في W3C، وبيقرّب المسافة بين المواصفات والتنفيذ.', true),
  ('james-okonkwo', 4, 'James Okonkwo', 'جيمس أوكونكو', 'Engineering Director', 'مدير هندسة', 'Cartwell', 'James oversees Cartwell’s frontend platform team, managing the monorepo that powers thousands of internal and merchant-facing applications. He’s a vocal advocate for developer experience as a product concern and has led the company’s migration to a unified build system serving over 300 engineers.', 'مسؤول عن فريق منصة الواجهات في Cartwell، والمستودع الواحد اللي بيشغّل آلاف التطبيقات، وقاد الانتقال لنظام بناء موحد لأكتر من 300 مهندس.', true),
  ('samuel-lindstrom', 5, 'Samuel Lindström', 'صامويل ليندستروم', 'Design Systems Lead', 'قائد أنظمة التصميم', 'Tessera', 'Samuel bridges the gap between design and engineering at Tessera, where he leads the team responsible for the company’s own internal design system. Previously a frontend architect at Spectra, he’s known for his work on design token standards and cross-platform component APIs.', 'بيوصل بين التصميم والهندسة في Tessera وبيقود نظام التصميم هناك. معروف بشغله على معايير متغيرات التصميم.', true),
  ('devon-park', 6, 'Devon Park', 'ديفون بارك', 'Frontend Architect', 'معماري واجهات', 'Luminary', 'Devon architects the rendering pipeline for Luminary’s browse experience, serving billions of page views monthly. His team pioneered partial hydration patterns that reduced time-to-interactive by 40% across the web client. He’s a regular speaker on server-side rendering strategies at scale.', 'مصمم خط العرض في Luminary اللي بيخدم مليارات الزيارات كل شهر، وفريقه قلل وقت التفاعل 40%.', false),
  ('marlon-reed', 7, 'Marlon Reed', 'مارلون ريد', 'Systems Architect', 'معماري أنظمة', 'Northstack', 'Marlon is the systems architect at Northstack, where he designed the company’s server infrastructure and the code generation engine that runs on it. He has strong opinions about context windows, server rack airflow, and why your deployment pipeline is wrong.', 'معماري الأنظمة في Northstack، صمم السيرفرات ومحرك توليد الكود اللي شغال عليها. وعنده آراء قوية في كل حاجة، من هوا غرفة السيرفرات لحد خط النشر بتاعك.', false),
  ('karim-haddad', 8, 'Karim Haddad', 'كريم حداد', 'Senior Developer Advocate', 'كبير دعاة المطورين', 'Cobalt', 'Karim works on the developer relations team at Cobalt, focusing on accessibility tooling and standards education. He created the popular “A11y Myths Busted” video series and contributes to the browser’s accessibility auditing rules. Before Cobalt, he worked as a frontend engineer at a leading accessibility consultancy.', 'بيشتغل مع المطورين في Cobalt على أدوات الوصول وتعليم المعايير. عمل سلسلة فيديوهات مشهورة بتصحح الخرافات، وبيساهم في قواعد الفحص جوه المتصفح.', true),
  ('lucas-moreau', 9, 'Lucas Moreau', 'لوكاس مورو', 'Senior Frontend Engineer', 'مهندس واجهات أول', 'Websmith', 'Lucas works on browser developer tools at Websmith, with a particular focus on CSS debugging and layout inspection features. He’s the creator of several popular CSS layout inspectors and contributes to CSS specifications at the W3C. He believes that better tools create better developers.', 'بيشتغل على أدوات المطورين في Websmith، وبالذات تصحيح CSS. عمل كذا أداة مشهورة لفحص التخطيط، ومؤمن إن الأداة الأحسن بتطلّع مطوّر أحسن.', true),
  ('marcus-chen', 10, 'Marcus Chen', 'ماركوس تشين', 'Staff UI Engineer', 'مهندس واجهات رئيسي', 'Nimbus', 'Marcus is a core contributor to a popular React meta-framework, focusing on server-side rendering and React Server Components integration. He joined Nimbus from Roamly, where he helped build their server-rendering infrastructure. He’s passionate about making complex patterns feel simple for everyday developers.', 'مساهم أساسي في إطار مشهور مبني على React، ومركز على العرض من السيرفر. بيحب يخلّي الأفكار المعقدة تبان بسيطة.', false),
  ('ryan-osullivan', 11, 'Ryan O’Sullivan', 'رايان أوسوليفان', 'DevTools Engineer', 'مهندس أدوات المطورين', 'Cobalt', 'Ryan builds the performance profiling tools in Cobalt’s browser DevTools, including the Performance panel and the Interactions timeline. Prior to Cobalt, he spent five years at a game studio optimizing WebGL rendering. He brings a frame-rate-obsessed mindset to everything he builds.', 'بيبني أدوات قياس الأداء جوه متصفح Cobalt. وقبلها قضى خمس سنين في استوديو ألعاب بيسرّع WebGL، ومن يومها وهو مهووس بعدد الإطارات.', true),
  ('faris-al-rashid', 12, 'Faris Al-Rashid', 'فارس الراشد', 'Senior UI Engineer', 'مهندس واجهات أول', 'Spectra', 'Faris works on Spectra’s web player, where he focuses on making rich media experiences accessible to all users. He helped build Spectra’s automated accessibility testing pipeline and regularly collaborates with blind and low-vision users to improve the listening experience on the web.', 'بيشتغل على مشغّل الصوت في Spectra، وبيخلّي الوسائط الغنية توصل لكل الناس. وبيتعاون باستمرار مع مستخدمين مكفوفين وضعاف نظر.', false),
  ('tom-kowalski', 13, 'Tom Kowalski', 'توم كوالسكي', 'Platform Engineer', 'مهندس منصات', 'Nimbus', 'Tom leads the infrastructure behind Nimbus’s deploy preview system, managing ephemeral environments at massive scale. He previously built CI/CD systems at a leading platform company and has deep expertise in containerization, edge networking, and developer workflow optimization.', 'ورا نظام نسخ المعاينة في Nimbus، وبيدير بيئات مؤقتة بأعداد ضخمة. خبير في الحاويات والشبكات وسير عمل المطورين.', true),
  ('malik-johnson', 14, 'Malik Johnson', 'مالك جونسون', 'Staff Engineer', 'مهندس رئيسي', 'Roamly', 'Malik is a CSS Working Group invited expert and the architect behind Roamly’s responsive design system. He’s been a leading voice in the container queries specification process and has helped ship container query-based layouts to production at Roamly, serving millions of users globally.', 'خبير مدعو في مجموعة CSS، ومعماري نظام التصميم المتجاوب في Roamly، وساعد في إن استعلامات الحاويات توصل لملايين المستخدمين.', false),
  ('danny-osei', 15, 'Danny Osei', 'داني أوسي', 'Senior Frontend Engineer', 'مهندس واجهات أول', 'Northstack', 'Danny is a senior frontend engineer at Northstack, where he led the video chat platform and the web player behind it. He specializes in compressing video in the browser as it is recorded, and has deep experience with WebRTC and codec tuning.', 'مهندس واجهات أول في Northstack، قاد منصة مكالمات الفيديو. متخصص في ضغط الفيديو جوه المتصفح وقت التسجيل.', false),
  ('carlos-rivera', 16, 'Carlos Rivera', 'كارلوس ريفيرا', 'Core Team Member', 'عضو الفريق الأساسي', 'Blaze', 'Carlos is a core maintainer of the Blaze build tool, working full-time on open source through community sponsorship. He focuses on build performance, plugin architecture, and module resolution. Before going full-time on OSS, he was a senior engineer at a leading observability company’s frontend platform team.', 'من الفريق الأساسي لأداة البناء Blaze، وشغال على المصدر المفتوح طول الوقت بدعم المجتمع.', false),
  ('henrik-bergstrom', 17, 'Henrik Bergström', 'هنريك بيرغستروم', 'UX Engineer', 'مهندس تجربة مستخدم', 'Paypath', 'Henrik works on Paypath’s payment interfaces, where accessible and intuitive form design directly impacts conversion rates. He led the redesign of the checkout form flow, improving completion rates by 12% while achieving WCAG 2.2 AAA compliance across all payment methods.', 'بيصمم واجهات الدفع في Paypath. قاد إعادة تصميم نموذج الدفع ورفع نسبة الإتمام 12% مع أعلى مستوى وصول.', false),
  ('kwame-asante', 18, 'Kwame Asante', 'كوامي أسانتي', 'Engineering Manager', 'مدير هندسة', 'Trackwise', 'Kwame manages Trackwise’s frontend platform team, where he oversees the integration of AI-powered features into the development workflow. Previously at a major developer tools company, he led their AI feature integration team. He’s a pragmatic voice in the conversation about AI’s role in software development.', 'بيدير فريق منصة الواجهات في Trackwise وبيدخل الذكاء الاصطناعي في الشغل اليومي، وصوت عاقل وسط الزحمة دي.', false),
  ('julian-petrov', 19, 'Julian Petrov', 'جوليان بيتروف', 'Runtime Engineer', 'مهندس بيئات تشغيل', 'Dawn', 'Julian works on Dawn’s web-standard APIs and server-side rendering capabilities. He’s a JavaScript runtime core collaborator and has deep expertise in runtime internals. His recent work focuses on making server-rendered HTML fast without requiring heavy framework abstractions.', 'بيشتغل على الواجهات القياسية في Dawn، وخبير في بيئات التشغيل من جوه. وآخر شغله إن الصفحات توصل بسرعة من غير أطر تقيلة.', false),
  ('oliver-chang', 20, 'Oliver Chang', 'أوليفر تشانغ', 'Principal Architect', 'كبير المعماريين', 'Crestline', 'Oliver oversees Crestline’s web performance infrastructure, optimizing page load and interaction performance for over three billion users. He co-created the INP metric proposal and led the adoption of React concurrent features at scale. He’s published extensively on real-user performance measurement.', 'مسؤول عن أداء الويب في Crestline لأكتر من تلات مليار مستخدم، وشارك في اقتراح مقياس INP.', false);

insert into devhorizon.talks (slug, speaker, day, track, starts_at, ends_at, room, title_en, title_ar, description_en, description_ar, is_highlight) values
  ('the-next-frontier-of-web-development', 'elias-vasquez', 1, 'keynote', '2027-11-15T09:00-08:00', '2027-11-15T10:00-08:00', 'A', 'The Next Frontier of Web Development', 'الحدود الجديدة لتطوير الويب', 'The opening keynote. Elias takes the audience on a tour of the web platform’s most transformative recent additions — from WebGPU to View Transitions to baseline support for container queries. He live-demos a full-stack application running entirely in the browser and makes the case that the gap between native and web has never been smaller.', 'جلسة الافتتاح. إلياس بياخدنا لفّة في أهم الإضافات الجديدة للويب، من WebGPU لحد View Transitions، وبيشغّل قدامنا تطبيق كامل جوه المتصفح بس، وبيوري إزاي المسافة بين التطبيقات الأصلية والويب عمرها ما كانت أصغر من كده.', false),
  ('profiling-react-renders-at-120fps', 'ryan-osullivan', 1, 'performance', '2027-11-15T10:00-08:00', '2027-11-15T11:00-08:00', 'B', 'Profiling React Renders at 120fps', 'قياس عرض React بسرعة 120 إطار', 'Modern devices support 120Hz displays, but most React apps struggle to maintain 60fps during complex interactions. Ryan demonstrates a systematic profiling workflow using browser DevTools, React profiling tools, and custom performance marks to find and fix render bottlenecks — from expensive selectors to unnecessary re-renders to layout thrashing.', 'الشاشات بقت 120 هرتز، ومعظم تطبيقات React بتعافر عشان توصل 60. رايان بيوري طريقة منظمة لقياس الأداء وإصلاح العرض البطيء.', false),
  ('video-compression-for-the-web-the-middle-out-approach', 'danny-osei', 1, 'performance', '2027-11-15T11:00-08:00', '2027-11-15T12:00-08:00', 'B', 'Video Compression for the Web: The Middle-Out Approach', 'ضغط الفيديو للويب من النص للأطراف', 'Modern video compression on the web is stuck between bloated codecs and unacceptable quality tradeoffs. Danny presents Northstack’s middle-out approach adapted for browser-based video delivery — achieving dramatically better compression ratios without sacrificing visual fidelity. He covers the WebCodecs API, adaptive bitrate strategies, and the real-world performance gains from rethinking how video data flows from server to screen.', 'داني بيعرض طريقة Northstack في ضغط الفيديو جوه المتصفح: حجم أصغر بكتير من غير ما الجودة تقع، مع واجهة WebCodecs والسرعات المتكيفة.', true),
  ('monorepos-at-scale-lessons-from-500-packages', 'james-okonkwo', 1, 'tooling', '2027-11-15T12:00-08:00', '2027-11-15T13:00-08:00', 'D', 'Monorepos at Scale: Lessons from 500 Packages', 'مستودع واحد: دروس من 500 حزمة', 'Cartwell’s frontend monorepo contains over 500 packages, dozens of apps, and is contributed to by 300+ engineers daily. James shares the hard-won lessons from building and maintaining this system — from dependency management and build caching to code ownership and migration strategies that don’t break everything.', 'مستودع Cartwell فيه أكتر من 500 حزمة وبيشتغل عليه 300 مهندس كل يوم. جيمس بيحكي الدروس الصعبة: الاعتماديات، وتخزين البناء، ومين مسؤول عن إيه.', false),
  ('css-container-queries-in-production', 'malik-johnson', 1, 'frontend', '2027-11-15T13:00-08:00', '2027-11-15T14:00-08:00', 'A', 'CSS Container Queries in Production', 'استعلامات الحاويات في الإنتاج', 'Container queries have shipped in every major browser, but adoption in production remains low. Malik shares Roamly’s journey of replacing hundreds of JavaScript-based responsive components with pure CSS container queries — the migration strategy, the surprising edge cases, and the performance wins that came from removing resize observers entirely.', 'مالك بيحكي إزاي Roamly بدّلت مئات المكونات المكتوبة بجافاسكريبت بـ CSS بس، والحالات الغريبة اللي قابلتهم، والسرعة اللي كسبوها.', true),
  ('aria-patterns-youre-probably-using-wrong', 'karim-haddad', 1, 'accessibility', '2027-11-15T15:00-08:00', '2027-11-15T16:00-08:00', 'C', 'ARIA Patterns You’re Probably Using Wrong', 'أنماط ARIA اللي غالبًا بتستخدمها غلط', 'Well-intentioned ARIA usage often makes interfaces less accessible, not more. Karim walks through the most commonly misused ARIA roles and properties — live regions that fire too often, menu roles on navigation, dialog traps that trap too much — and shows how to audit and fix them using your browser’s built-in accessibility tools.', 'ARIA بنية حلوة ساعات بتخلي الواجهة أصعب. كريم بيمر على أكتر الأدوار اللي بتتفهم غلط، وإزاي تفحصها وتصلحها بأدوات المتصفح.', false),
  ('ai-powered-developer-tools-hype-vs-reality', 'kwame-asante', 1, 'tooling', '2027-11-15T16:00-08:00', '2027-11-15T17:00-08:00', 'D', 'AI-Powered Developer Tools: Hype vs. Reality', 'أدوات الذكاء الاصطناعي للمطورين: الكلام والحقيقة', 'AI coding assistants are everywhere, but how much do they actually help? Kwame presents data from Trackwise’s internal study of AI tool adoption — what tasks they accelerate, where they introduce subtle bugs, and how his team built guardrails that let engineers use AI assistance confidently without sacrificing code quality.', 'كوامي بيعرض أرقام من دراسة حقيقية: الأدوات دي بتسرّع إيه، وبتدخّل أخطاء فين، وإزاي فريقه حط قواعد تخليهم يستخدموها وهم مطمنين.', false),
  ('server-side-rendering-without-the-framework', 'julian-petrov', 2, 'frontend', '2027-11-16T09:00-08:00', '2027-11-16T10:00-08:00', 'A', 'Server-Side Rendering Without the Framework', 'العرض من السيرفر من غير إطار عمل', 'What if you could get the benefits of SSR — fast first paint, SEO, progressive enhancement — without adopting a heavy meta-framework? Julian demonstrates how Dawn’s built-in server and web-standard APIs make it possible to build server-rendered applications with vanilla HTML, CSS, and minimal JavaScript.', 'جوليان بيوري إزاي تاخد كل مزايا العرض من السيرفر بـ HTML و CSS عاديين وأقل جافاسكريبت، من غير إطار تقيل.', false),
  ('eliminating-layout-shift-once-and-for-all', 'arjun-patel', 2, 'performance', '2027-11-16T10:00-08:00', '2027-11-16T11:00-08:00', 'B', 'Eliminating Layout Shift Once and For All', 'نخلص من قفز الصفحة للأبد', 'Cumulative Layout Shift remains one of the most frustrating user experience problems on the web. Arjun breaks down the root causes — from font loading to dynamic ad injection to lazy-loaded images — and presents a systematic approach to achieving zero CLS scores using modern CSS techniques and resource hints.', 'أرجون بيشرح أسباب قفز المحتوى وقت التحميل، من الخطوط للإعلانات للصور، وطريقة منظمة توصل بيها لصفر.', false),
  ('designing-accessible-audio-experiences', 'faris-al-rashid', 2, 'accessibility', '2027-11-16T11:00-08:00', '2027-11-16T12:00-08:00', 'C', 'Designing Accessible Audio Experiences', 'تصميم تجارب صوتية للجميع', 'Audio-heavy web applications present unique accessibility challenges that go beyond alt text and captions. Faris shares how Spectra’s team redesigned the web player’s interface to work seamlessly with screen readers, keyboard navigation, and alternative input devices — without compromising the rich, visual experience that sighted users expect.', 'فارس بيحكي إزاي Spectra أعادت تصميم المشغّل عشان يشتغل مع قارئات الشاشة ولوحة المفاتيح، من غير ما يخسر شكله.', true),
  ('teaching-machines-to-write-code-building-foreman', 'marlon-reed', 2, 'tooling', '2027-11-16T12:00-08:00', '2027-11-16T13:00-08:00', 'D', 'Teaching Machines to Write Code: Building Foreman', 'نعلّم الآلة تكتب كود: بناء Foreman', 'Code generation is only as good as the architecture underneath it. Marlon walks through the design of Foreman, Northstack’s code generation system — from training data curation and model architecture to the server infrastructure that runs it. He covers the hard tradeoffs between latency and accuracy, why most AI coding tools get context windows wrong, and what it takes to trust machine-written code in production.', 'مارلون بياخدنا جوه نظام توليد الكود في Northstack، من اختيار البيانات لحد السيرفرات، والموازنة الصعبة بين السرعة والدقة.', false),
  ('type-safe-design-tokens-across-platforms', 'samuel-lindstrom', 2, 'frontend', '2027-11-16T13:00-08:00', '2027-11-16T14:00-08:00', 'A', 'Type-Safe Design Tokens Across Platforms', 'متغيرات تصميم آمنة على كل المنصات', 'Design tokens promise a single source of truth, but the reality is messy — different platforms, different formats, different constraints. Samuel presents Tessera’s approach to generating type-safe token APIs for web, iOS, and Android from a single token definition, using code generation to eliminate the drift between design and implementation.', 'صامويل بيوري إزاي Tessera بتولّد متغيرات التصميم للويب و iOS وأندرويد من تعريف واحد، من غير ما التصميم والتنفيذ يبعدوا عن بعض.', false),
  ('inside-a-modern-bundler-an-architectural-deep-dive', 'carlos-rivera', 2, 'performance', '2027-11-16T14:00-08:00', '2027-11-16T15:00-08:00', 'B', 'Inside a Modern Bundler: An Architectural Deep Dive', 'جوه أداة بناء حديثة', 'Blaze’s speed isn’t magic — it’s the result of deliberate architectural decisions about module resolution, dependency pre-bundling, and HMR propagation. Carlos opens the hood on the bundler’s internals, explaining how native ES modules and modern compilation tools work together, and what the team is planning next.', 'سرعة Blaze مش سحر. كارلوس بيفتح غطا الموتور ويشرح القرارات المعمارية اللي وراها، واللي جاي بعد كده.', false),
  ('browser-devtools-hidden-gems-for-css-debugging', 'lucas-moreau', 2, 'tooling', '2027-11-16T16:00-08:00', '2027-11-16T17:00-08:00', 'D', 'Browser DevTools: Hidden Gems for CSS Debugging', 'كنوز مستخبية في أدوات المتصفح لتصحيح CSS', 'Your browser’s developer tools contain powerful CSS debugging features that most developers don’t know exist. Lucas demos the Flexbox and Grid inspectors, the font editor, the animation timeline, and the container query visualization tools — showing how each one can shave hours off common layout debugging tasks.', 'لوكاس بيوري فاحص Flexbox و Grid ومحرر الخطوط وخط الحركة، وإزاي كل واحد فيهم يوفّر عليك ساعات.', false),
  ('react-server-components-a-practical-deep-dive', 'marcus-chen', 3, 'frontend', '2027-11-17T09:00-08:00', '2027-11-17T10:00-08:00', 'A', 'React Server Components: A Practical Deep Dive', 'مكونات السيرفر في React عمليًا', 'Server Components promise smaller bundles and faster pages, but the mental model shift is real. Marcus cuts through the theory and focuses on the practical: when to use client vs server components, how data fetching patterns change, what happens to your existing state management, and the gotchas his team hit building real features at Nimbus.', 'ماركوس بيسيب النظري ويركز على العملي: إمتى تستخدم مكون سيرفر، والبيانات بتتجاب إزاي، والمطبات اللي قابلت فريقه.', false),
  ('web-performance-at-billion-user-scale', 'oliver-chang', 3, 'performance', '2027-11-17T10:00-08:00', '2027-11-17T11:00-08:00', 'B', 'Web Performance at Billion-User Scale', 'أداء الويب لمليار مستخدم', 'When your user base spans every device, network condition, and browser version on the planet, performance optimization looks very different. Oliver shares Crestline’s approach to real-user monitoring, adaptive serving, and the INP-focused optimizations that improved interaction responsiveness for over a billion monthly users.', 'لما مستخدمينك على كل جهاز وكل شبكة في العالم، الأداء بيبقى حاجة تانية. أوليفر بيحكي إزاي Crestline بتقيس وبتحسّن.', false),
  ('screen-readers-deserve-better-components', 'naoki-tanaka', 3, 'accessibility', '2027-11-17T11:00-08:00', '2027-11-17T12:00-08:00', 'C', 'Screen Readers Deserve Better Components', 'قارئات الشاشة تستاهل مكونات أحسن', 'Most component libraries claim accessibility support, but the screen reader experience often tells a different story. Naoki demonstrates real-world failures he’s found in popular UI libraries, explains why they happen, and walks through the process of building components that genuinely work with assistive technologies across platforms.', 'ناوكي بيوري مشاكل حقيقية في مكتبات مشهورة، وليه بتحصل، وإزاي تبني مكونات شغالة فعلًا مع كل التقنيات المساعدة.', false),
  ('deploy-preview-environments-that-scale', 'tom-kowalski', 3, 'tooling', '2027-11-17T12:00-08:00', '2027-11-17T13:00-08:00', 'D', 'Deploy Preview Environments That Scale', 'نسخ معاينة لكل تعديل، بأي عدد', 'Every pull request deserves a live preview, but spinning up isolated environments for hundreds of daily PRs is an infrastructure challenge. Tom explains how Nimbus’s preview deployment system handles ephemeral environments at scale — from instant cold starts and database branching to URL routing and automatic cleanup.', 'توم بيشرح إزاي Nimbus بتفتح بيئة كاملة لكل طلب دمج في ثواني، وتنضفها بعده لوحدها.', true),
  ('streaming-server-components-for-instant-pages', 'devon-park', 3, 'performance', '2027-11-17T14:00-08:00', '2027-11-17T15:00-08:00', 'B', 'Streaming Server Components for Instant Pages', 'صفحات فورية بالبث من السيرفر', 'Luminary’s browse experience needs to feel instant despite loading personalized content from dozens of microservices. Devon reveals how his team uses streaming server components with progressive rendering to show meaningful content in under 200ms, and the architecture patterns that make selective hydration practical at their scale.', 'ديفون بيكشف إزاي فريقه بيعرض محتوى حقيقي في أقل من 200 مللي ثانية مع إن الصفحة بتتجمع من عشرات الخدمات.', false),
  ('accessible-payment-forms-that-convert', 'henrik-bergstrom', 3, 'accessibility', '2027-11-17T15:00-08:00', '2027-11-17T16:00-08:00', 'C', 'Accessible Payment Forms That Convert', 'نماذج دفع سهلة على الكل وبتبيع أكتر', 'Paypath processes billions in payments, and every form field is a potential point of abandonment. Henrik presents hard data on how accessibility improvements to the checkout flow directly increased conversion rates — proving that accessible design isn’t just the right thing to do, it’s measurably better for business.', 'هنريك بيعرض أرقام بتثبت إن تسهيل نموذج الدفع على كل الناس رفع المبيعات على طول.', false);
