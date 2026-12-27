// How fast the bey turns on screen for the spin it has (D-173). The panel shows spin × 16000: it stays fast until about 500
// and only at 100 it is as slow as it used to be at 2000. Above 46 rad/s, 60 frames per second would make it look slower.
const MAX = 46; // rad/s
export const girar = (spin) => (MAX * Math.max(0, spin)) / (Math.max(0, spin) + 0.019);
export const vento = (spin) => girar(spin) / girar(1); // 0..1, for the wind around it
export const bamboleio = (spin) => Math.max(0, 0.12 - Math.max(0, spin)); // the wobble of the end comes late too
