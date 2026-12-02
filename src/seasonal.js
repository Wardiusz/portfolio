const greetings = {
  default: ['Hello!', 'Witaj!', '¡Hola!', 'こんにちは！'],
  christmas: ['Merry Christmas!', 'Wesołych świąt!', '¡Feliz navidad!', 'ハッピークリスマス！'],
  easter: ['Happy Easter!', 'Wesołego Alleluja!', '¡Felices Pascuas!', 'イースター、おめでとう！'],
  newyear: ['Happy New Year!', 'Szczęśliwego Nowego Roku!', '¡Feliz año nuevo!', 'あけましておめでとう！'],
};
export function seasonalTheme(now = new Date()) {
  const month = now.getMonth(), date = now.getDate();
  const theme = (month === 11 && date === 31) || (month === 0 && date <= 7) ? 'newyear'
    : month === 11 || (month === 0 && date <= 10) ? 'christmas'
    : month === 3 ? 'easter' : 'default';
    
  return { theme, words: greetings[theme] };
}
