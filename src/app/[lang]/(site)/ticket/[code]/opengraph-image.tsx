import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { notFound } from 'next/navigation';
import { ImageResponse } from 'next/og';

import { code39 } from '@/lib/code39';
import { getTicket } from '@/server/conference';

export const alt = 'A ticket to DevHorizon';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const INK = '#00151d';
const BAR = 2;
/** The picture's face has Latin letters only. For other names the ticket speaks for itself. */
const isLatin = (text: string) => /^[\u0020-\u024f]+$/.test(text);

/** What a shared ticket looks like in a chat. */
export default async function TicketPicture({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const ticket = /^DH[0-9A-Z]{8}$/.test(code) ? await getTicket(code) : null;
  if (!ticket) notFound();
  const { bars, width } = code39(code);
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        background: INK,
        padding: 60,
        color: INK,
        fontFamily: 'Chakra',
      }}
    >
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#fcefe8',
          padding: 48,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 34 }}>
          <span>DEVHORIZON_27</span>
          <span>{`No. ${String(ticket.number).padStart(4, '0')}`}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 88, lineHeight: 1 }}>
            {isLatin(ticket.name) ? `${ticket.name}_` : 'where code meets the machine_'}
          </span>
          <span style={{ fontSize: 32, marginTop: 20 }}>{isLatin(ticket.role) ? ticket.role : ''}</span>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            borderTop: `6px solid ${INK}`,
            paddingTop: 24,
            fontSize: 28,
          }}
        >
          <span>NOV 15-17, 2027</span>
          <span>PIER 70, SF</span>
        </div>
      </div>
      <div
        style={{
          width: 130,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#b5e9fc',
          borderLeft: `6px dashed ${INK}`,
        }}
      >
        <svg width={80} height={width * BAR} viewBox={`0 0 40 ${width}`} preserveAspectRatio="none">
          {bars.map(({ x, width: wide }) => (
            <rect key={x} y={x} height={wide} width="40" fill={INK} />
          ))}
        </svg>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        {
          name: 'Chakra',
          data: await readFile(join(process.cwd(), 'public/fonts/chakra-petch-bold.ttf')),
          weight: 700,
        },
      ],
    },
  );
}
