// 블록 캐릭터 정의. 나중에 완성도 있는 캐릭터로 바꿀 때는 이 파일만 고치면 된다.
// 단위 m, 원점은 발밑, +z 가 앞(캐릭터의 오른손은 -x).
// 부품: [관절, 크기[x,y,z], 중심[x,y,z], 색]  색이 '@키' 면 유닛별 색상표에서 고른다.

const part = (role, size, pos, color) => ({ role, size, pos, color });

const SKIN = '#d9a47c';
const WOOD = '#6b4a2b';
const STEEL = '#c3c7cd';
const IRON = '#6f747c';
const LEATHER = '#3f2b1c';
const GOLD = '#d9b04a';

const legs = (x, size, color) => [
  part('legL', size, [x, size[1] / 2, 0], color),
  part('legR', size, [-x, size[1] / 2, 0], color),
];

const peasant = {
  pivots: { legL: [0.13, 0.72, 0], legR: [-0.13, 0.72, 0], armO: [0.34, 1.3, 0], armW: [-0.34, 1.3, 0] },
  parts: [
    ...legs(0.13, [0.2, 0.72, 0.22], '@pants'),
    part('body', [0.52, 0.62, 0.3], [0, 1.03, 0], '@tunic'),
    part('body', [0.54, 0.09, 0.32], [0, 0.77, 0], LEATHER),
    part('body', [0.3, 0.3, 0.3], [0, 1.5, 0], SKIN),
    part('body', [0.35, 0.13, 0.35], [0, 1.69, -0.01], '@cap'),
    part('armO', [0.14, 0.58, 0.16], [0.34, 1.03, 0], '@tunic'),
    part('armW', [0.14, 0.58, 0.16], [-0.34, 1.03, 0], '@tunic'),
    part('armW', [0.06, 1.55, 0.06], [-0.34, 1.12, 0.2], WOOD),
    part('armW', [0.13, 0.24, 0.05], [-0.34, 2.0, 0.2], STEEL),
  ],
};

// 가끔 섞이는 깃발병 (농민병 색 변형의 일부)
const banner = [
  part('body', [0.07, 2.2, 0.07], [0.12, 1.75, -0.2], WOOD),
  part('body', [0.66, 0.5, 0.03], [0.12, 2.55, -0.2], '@banner'),
  part('body', [0.2, 0.2, 0.04], [0.12, 2.55, -0.2], GOLD),
];

const shield = {
  pivots: { legL: [0.14, 0.72, 0], legR: [-0.14, 0.72, 0], armO: [0.38, 1.34, 0], armW: [-0.38, 1.34, 0] },
  parts: [
    ...legs(0.14, [0.23, 0.72, 0.25], '@pants'),
    part('body', [0.6, 0.66, 0.34], [0, 1.05, 0], '@tunic'),
    part('body', [0.3, 0.28, 0.3], [0, 1.52, 0], SKIN),
    part('body', [0.38, 0.19, 0.38], [0, 1.72, 0], IRON),
    part('body', [0.07, 0.17, 0.05], [0, 1.58, 0.17], IRON),
    part('body', [0.15, 0.6, 0.16], [0.38, 1.06, 0.06], '@tunic'),
    part('body', [0.9, 1.16, 0.08], [0.08, 0.96, 0.36], '@crest'),
    part('body', [0.12, 1.02, 0.02], [0.08, 0.96, 0.41], GOLD),
    part('body', [0.74, 0.12, 0.02], [0.08, 1.14, 0.41], GOLD),
    part('body', [0.22, 0.22, 0.08], [0.08, 1.14, 0.43], STEEL),
    part('armW', [0.15, 0.6, 0.16], [-0.38, 1.06, 0], '@tunic'),
    part('armW', [0.07, 0.78, 0.03], [-0.4, 1.36, 0.16], STEEL),
    part('armW', [0.24, 0.05, 0.07], [-0.4, 0.96, 0.16], GOLD),
  ],
};

const archer = {
  pivots: { legL: [0.12, 0.72, 0], legR: [-0.12, 0.72, 0], armO: [0.33, 1.3, 0], armW: [-0.33, 1.3, 0] },
  parts: [
    ...legs(0.12, [0.19, 0.72, 0.21], '@pants'),
    part('body', [0.48, 0.6, 0.28], [0, 1.02, 0], '@tunic'),
    part('body', [0.28, 0.28, 0.28], [0, 1.47, 0], SKIN),
    part('body', [0.36, 0.22, 0.36], [0, 1.65, -0.02], '@cap'),
    part('body', [0.36, 0.3, 0.1], [0, 1.48, -0.16], '@cap'),
    part('body', [0.16, 0.56, 0.16], [-0.12, 1.2, -0.23], LEATHER),
    part('body', [0.12, 0.14, 0.1], [-0.12, 1.55, -0.23], '#e6dfcc'),
    part('armO', [0.13, 0.56, 0.15], [0.33, 1.03, 0], '@tunic'),
    // 활: 팔을 앞으로 들면 세로가 된다
    part('armO', [0.05, 0.05, 0.22], [0.33, 0.74, 0.05], WOOD),
    part('armO', [0.05, 0.05, 0.36], [0.33, 0.78, 0.32], WOOD),
    part('armO', [0.05, 0.05, 0.36], [0.33, 0.78, -0.22], WOOD),
    part('armW', [0.13, 0.56, 0.15], [-0.33, 1.03, 0], '@tunic'),
  ],
};

const horseLeg = (role, x, z) => part(role, [0.17, 0.78, 0.19], [x, 0.39, z], '@horse');

const cavalry = {
  pivots: { hlFL: [0.22, 0.8, 0.56], hlFR: [-0.22, 0.8, 0.56], hlBL: [0.22, 0.8, -0.56], hlBR: [-0.22, 0.8, -0.56] },
  parts: [
    part('horse', [0.62, 0.62, 1.45], [0, 1.07, 0], '@horse'),
    part('horse', [0.3, 0.66, 0.34], [0, 1.48, 0.72], '@horse'),
    part('horse', [0.27, 0.3, 0.54], [0, 1.8, 0.98], '@horse'),
    part('horse', [0.1, 0.52, 0.42], [0, 1.66, 0.58], '@mane'),
    part('horse', [0.15, 0.58, 0.15], [0, 1.02, -0.8], '@mane'),
    horseLeg('hlFL', 0.22, 0.56), horseLeg('hlFR', -0.22, 0.56),
    horseLeg('hlBL', 0.22, -0.56), horseLeg('hlBR', -0.22, -0.56),
    part('horse', [0.68, 0.3, 0.74], [0, 1.26, 0], '@cloth'),
    part('horse', [0.46, 0.62, 0.3], [0, 1.7, -0.06], '@tunic'),
    part('horse', [0.28, 0.28, 0.28], [0, 2.15, -0.06], SKIN),
    part('horse', [0.36, 0.21, 0.36], [0, 2.31, -0.06], STEEL),
    part('horse', [0.07, 0.24, 0.3], [0, 2.5, -0.1], '@cloth'),
    part('horse', [0.15, 0.55, 0.19], [0.39, 1.34, 0.04], IRON),
    part('horse', [0.15, 0.55, 0.19], [-0.39, 1.34, 0.04], IRON),
    part('horse', [0.07, 0.07, 2.7], [-0.37, 1.72, 0.66], WOOD),
    part('horse', [0.11, 0.11, 0.26], [-0.37, 1.72, 2.1], STEEL),
  ],
};

export const MODELS = { peasant, shield, archer, cavalry };
export const BANNER = banner;

// 유닛마다 variant(0~1)로 색 조합을 고른다
export const VARIANTS = {
  peasant: [
    { tunic: '#a8763a', pants: '#54402f', cap: '#6b4b2c' },
    { tunic: '#8f4a2f', pants: '#47372a', cap: '#3f2c1e' },
    { tunic: '#5a6f86', pants: '#3f362e', cap: '#2f3d4d' },
    { tunic: '#7d7540', pants: '#4a3c2a', cap: '#59532d' },
    { tunic: '#a18e6d', pants: '#514536', cap: '#6c5d45' },
  ],
  shield: [
    { tunic: '#7f858f', pants: '#3e4248', crest: '#a3362a' },
    { tunic: '#767d87', pants: '#393d44', crest: '#2e4c86' },
  ],
  archer: [
    { tunic: '#41633a', pants: '#4a3b28', cap: '#2b4526' },
    { tunic: '#55622f', pants: '#463826', cap: '#38421f' },
  ],
  cavalry: [
    { horse: '#4d3324', mane: '#22170f', cloth: '#96202d', tunic: '#9ba1ab' },
    { horse: '#302621', mane: '#141010', cloth: '#25417d', tunic: '#8f959f' },
    { horse: '#80593a', mane: '#3a2718', cloth: '#96202d', tunic: '#a3a8b1' },
  ],
};

export const BANNER_COLORS = ['#a3362a', '#2e4c86', '#7a2f6b'];
