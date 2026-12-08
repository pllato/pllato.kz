export function isPrivateServiceMessage(text) {
  return /^\d{6} — код подтверждения Pllato\b/u.test(text)
    || /https:\/\/pllato\.kz\/app\/hr\/intake\.html#[a-f0-9]{64}/i.test(text);
}
