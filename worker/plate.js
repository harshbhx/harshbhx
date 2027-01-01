// The plate. Somebody presses it, and it turns so he sees the other half.
const PEN = { dark: '#9dbeff', light: '#1f43c4', small: '#4f8bff' }; // the pen I use on dark pages, on white ones, and on phones

/** svg: plate.svg, or plate-turned.svg. Both write with whatever colour the picture has. */
export const plate = (svg, theme) => svg.replace('<svg ', `<svg color="${PEN[theme]}" `);
