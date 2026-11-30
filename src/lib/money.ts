const peso = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
});

export function formatMoney(value: number | string | null | undefined) {
  return peso.format(Number(value ?? 0));
}
