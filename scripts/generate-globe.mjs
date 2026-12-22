import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { geoGraticule, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const topology = JSON.parse(readFileSync(require.resolve("world-atlas/land-110m.json"), "utf8"));
const land = feature(topology, topology.objects.land);
const projection = geoOrthographic()
  .translate([240, 204])
  .scale(166)
  .rotate([-75, -20, -8])
  .clipAngle(90)
  .precision(0.15);
const path = geoPath(projection);
const landPath = path(land);
const gridPath = path(geoGraticule().step([15, 15])());

// The coastline comes from Natural Earth via world-atlas.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 432" fill="none">
  <defs>
    <radialGradient id="halo">
      <stop stop-color="#4e8fe6" stop-opacity=".2"/>
      <stop offset=".72" stop-color="#6da9ec" stop-opacity=".09"/>
      <stop offset="1" stop-color="#6da9ec" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="ocean" cx="28%" cy="23%" r="83%">
      <stop stop-color="#86d6f3"/>
      <stop offset=".28" stop-color="#4d9ee5"/>
      <stop offset=".61" stop-color="#2864c5"/>
      <stop offset=".86" stop-color="#183b92"/>
      <stop offset="1" stop-color="#10245f"/>
    </radialGradient>
    <linearGradient id="land" x1="105" y1="53" x2="365" y2="358" gradientUnits="userSpaceOnUse">
      <stop stop-color="#e2f5f6"/>
      <stop offset=".44" stop-color="#a7d9e7"/>
      <stop offset=".76" stop-color="#70aaca"/>
      <stop offset="1" stop-color="#426da6"/>
    </linearGradient>
    <radialGradient id="shade" cx="29%" cy="23%" r="84%">
      <stop offset=".35" stop-color="#17357a" stop-opacity="0"/>
      <stop offset=".65" stop-color="#17357a" stop-opacity=".04"/>
      <stop offset=".87" stop-color="#10235b" stop-opacity=".31"/>
      <stop offset="1" stop-color="#0a184c" stop-opacity=".7"/>
    </radialGradient>
    <radialGradient id="gloss" cx="28%" cy="20%" r="52%">
      <stop stop-color="#e2f8ff" stop-opacity=".36"/>
      <stop offset=".55" stop-color="#c8efff" stop-opacity=".08"/>
      <stop offset="1" stop-color="#c8efff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="shadow">
      <stop stop-color="#233e6c" stop-opacity=".25"/>
      <stop offset="1" stop-color="#233e6c" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="sphere"><circle cx="240" cy="204" r="166"/></clipPath>
  </defs>
  <circle cx="240" cy="204" r="218" fill="url(#halo)"/>
  <ellipse cx="244" cy="399" rx="130" ry="19" fill="url(#shadow)"/>
  <ellipse cx="240" cy="204" rx="213" ry="65" transform="rotate(-23 240 204)" stroke="#79a9df" stroke-opacity=".48" stroke-width="1.2"/>
  <circle cx="240" cy="204" r="168" stroke="#88c4f3" stroke-opacity=".48" stroke-width="2"/>
  <g clip-path="url(#sphere)">
    <circle cx="240" cy="204" r="166" fill="url(#ocean)"/>
    <path d="${landPath}" fill="url(#land)" stroke="#c8ebee" stroke-opacity=".4" stroke-width=".55" stroke-linejoin="round"/>
    <path d="${gridPath}" stroke="#d4efff" stroke-opacity=".27" stroke-width=".7"/>
    <circle cx="240" cy="204" r="166" fill="url(#shade)"/>
    <circle cx="240" cy="204" r="166" fill="url(#gloss)"/>
  </g>
  <circle cx="240" cy="204" r="165.5" stroke="#a4d7f4" stroke-opacity=".5"/>
  <path d="M27 204 A213 65 0 0 0 453 204" transform="rotate(-23 240 204)" stroke="#6d9dd4" stroke-opacity=".68" stroke-width="1.3"/>
  <circle cx="43" cy="287" r="3.5" fill="#4478d4" stroke="#d7e8fb" stroke-width="1.5"/>
  <circle cx="438" cy="123" r="2.5" fill="#76a6e4" stroke="#d7e8fb" stroke-width="1"/>
</svg>`;

writeFileSync(new URL("../public/images/earth-globe.svg", import.meta.url), svg, "utf8");
