const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const time = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
export const money = (cents: number) => currency.format(cents / 100);
export const clock = (iso: string) => time.format(new Date(iso));
