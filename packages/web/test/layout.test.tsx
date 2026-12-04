// Spec 02 task 5.1: numbered room markers on the drawing, matching numbered room cards.
import fc from 'fast-check';
import { JSDOM } from 'jsdom';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ghostBox, ghostPosition, House, MARKER_AT, MARKER_R, roomNumbers, ROOM_ROW_MAX } from '../src/House.tsx';
import { type Room, ROOMS } from '../src/rooms.ts';
import { viewModel } from '../src/view.ts';
import { sampleBundle } from './helpers.ts';

type Box = { x0: number; x1: number; y0: number; y1: number };
const hit = (a: Box, b: Box): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const markerBox = (r: Room): Box => ({ x0: MARKER_AT[r].x - MARKER_R, x1: MARKER_AT[r].x + MARKER_R, y0: MARKER_AT[r].y - MARKER_R, y1: MARKER_AT[r].y + MARKER_R });

describe('room markers', () => {
  it('P02.6: for any ghosts per room and any width from 360 to 1440 px, no marker touches a ghost or another marker', () => {
    const counts = fc.record(Object.fromEntries(ROOMS.map((r) => [r, fc.integer({ min: 0, max: ROOM_ROW_MAX[r] })])) as Record<Room, fc.Arbitrary<number>>);
    fc.assert(
      fc.property(counts, fc.integer({ min: 360, max: 1440 }), (n, width) => {
        for (const r of ROOMS) for (const s of ROOMS) if (r < s) expect(hit(markerBox(r), markerBox(s)), `${r} and ${s}`).toBe(false);
        for (const room of ROOMS) {
          for (let slot = 0; slot < n[room]; slot++) {
            const g = ghostBox(ghostPosition({ room, slot, of: n[room] }), width);
            for (const r of ROOMS) expect(hit(g, markerBox(r)), `${room} ghost ${slot} of ${n[room]} on the ${r} marker at ${width} px`).toBe(false);
          }
        }
      }),
    );
  });

  it('02:3.8 each room with an item gets one number on the drawing and the same number on its card', async () => {
    for (const id of ['perdido', 'example-ny'] as const) {
      const vm = viewModel(await sampleBundle(id));
      const nums = roomNumbers(vm);
      const used = ROOMS.filter((r) => vm.byRoom[r].ghosts.length + vm.byRoom[r].quiet.length + vm.byRoom[r].counted.length > 0);
      expect(used.map((r) => nums[r])).toEqual(used.map((_, i) => i + 1));
      const doc = new JSDOM(renderToStaticMarkup(<House vm={vm} onOpen={() => undefined} />)).window.document;
      const markers = [...doc.querySelectorAll('svg .marker text')].map((t) => t.textContent);
      const cards = [...doc.querySelectorAll('.room-card')].map((c) => c.querySelector('.room-num')?.textContent);
      expect(markers).toEqual(used.map((_, i) => String(i + 1)));
      expect(cards).toEqual(markers);
      expect(doc.querySelectorAll('svg text.room-label')).toHaveLength(0);
    }
  });
});
