const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const cx = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(' ');

export const fmt = (n: number | string | null | undefined) =>
  'LKR ' + Math.round(Number(n || 0)).toLocaleString('en-US');

export const money = (n: number | string | null | undefined) =>
  Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const num = (n: number | string | null | undefined) =>
  Math.round(Number(n || 0)).toLocaleString('en-US');

export const fmtDate = (iso: string | null | undefined) => {
  if (!iso) return '—';
  const parts = iso.slice(0, 10).split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]} ${MONTHS[Number(parts[1]) - 1] || parts[1]} ${parts[0]}`;
};

export const addMonths = (iso: string, months: number) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + months, d)).toISOString().slice(0, 10);
};

export const warrantyLabel = (months: number) => {
  if (!months) return 'No warranty';
  if (months % 12 === 0) {
    const yrs = months / 12;
    return `${yrs} Year${yrs > 1 ? 's' : ''}`;
  }
  return `${months} Month${months > 1 ? 's' : ''}`;
};

export const isLowStock = (p: { stock: number; reorderLevel: number }) => p.stock <= p.reorderLevel;

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function words999(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const out: string[] = [];
  if (h) out.push(ONES[h] + ' Hundred');
  if (r) out.push(r < 20 ? ONES[r] : TENS[Math.floor(r / 10)] + (r % 10 ? '-' + ONES[r % 10] : ''));
  return out.join(' ');
}

export function amountInWords(amount: number): string {
  const whole = Math.floor(amount);
  const cents = Math.round((amount - whole) * 100);
  const parts: string[] = [];
  let rem = whole;
  const scales: Array<[string, number]> = [['Billion', 1e9], ['Million', 1e6], ['Thousand', 1e3]];
  for (const [label, div] of scales) {
    const q = Math.floor(rem / div);
    if (q) {
      parts.push(words999(q) + ' ' + label);
      rem %= div;
    }
  }
  if (rem) parts.push(words999(rem));
  return `Rupees ${parts.join(' ') || 'Zero'}${cents ? ` and ${words999(cents)} Cents` : ''} Only`;
}

export const CATEGORIES = ['All', 'CPUs', 'Motherboards', 'RAM', 'GPUs', 'Storage', 'PSUs', 'Cases', 'Spare Parts'] as const;
