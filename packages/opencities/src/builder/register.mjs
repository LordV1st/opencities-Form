// Germany's register of power plants, the Marktstammdatenregister. It answers without a key.
import { getJson } from "./net.mjs";

const REGISTER = "https://www.marktstammdatenregister.de/MaStR/Einheit/EinheitJson/GetErweiterteOeffentlicheEinheitStromerzeugung";
/** Its days are milliseconds at midnight in Germany, so noon is always the right day. */
export const dayOf = (v) => (v ? new Date(Number(/\d+/.exec(v)[0]) + 12 * 36e5).toISOString().slice(0, 10) : undefined);
/** Every plant that fits, as the register has it. Names in it can be those of private people, so never keep them. */
export async function ask(filter) {
  const { Data, Total } = await getJson(`${REGISTER}?${new URLSearchParams({ page: "1", pageSize: "1000", filter })}`, { maxAge: 0 });
  if (Total > Data.length) throw new Error("Too many plants for one answer.");
  return Data;
}
