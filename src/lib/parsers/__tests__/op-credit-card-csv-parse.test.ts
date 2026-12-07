import { readFileSync } from "fs";
import path from "path";
import { describe, it, expect } from "vitest";
import { parseOPCreditCardCsvFile } from "../op-credit-card-csv-parse";

function fixturePath(name: string): string {
  return path.join(process.cwd(), "test-fixtures", name);
}

function fileFromFixture(name: string): File {
  const content = readFileSync(fixturePath(name), "utf-8");
  return new File([content], name, { type: "text/csv" });
}

describe("parseOPCreditCardCsvFile", () => {
  it("parses OP Credit Card CSV and returns transactions", async () => {
    const file = fileFromFixture("op-credit-card-sample.csv");
    const transactions = await parseOPCreditCardCsvFile(file);

    expect(transactions).toHaveLength(5);
    expect(transactions[0]).toMatchObject({
      date: "06/12/2026",
      amount: -90,
      amountEur: -90,
      payee: "FTC ESPOO ISO OMENA 2, FI",
      transactionType: "Osto",
      month: 12,
      year: 2026,
    });
    expect(transactions[1]).toMatchObject({
      date: "06/12/2026",
      amount: -3.3,
      payee: "HSL MOBIILI",
      transactionType: "Osto",
    });
    expect(transactions[2]).toMatchObject({
      date: "04/12/2026",
      amount: -11.38,
      payee: "LIDLHELSINKIPAKILA",
    });
    expect(transactions[3]).toMatchObject({
      date: "29/11/2026",
      amount: -48,
      payee: "Prisma Jumbo",
      month: 11,
      year: 2026,
    });
  });

  it("uses value date and keeps signed amounts", async () => {
    const file = fileFromFixture("op-credit-card-sample.csv");
    const transactions = await parseOPCreditCardCsvFile(file);

    expect(transactions.map((t) => t.date)).toEqual([
      "06/12/2026",
      "06/12/2026",
      "04/12/2026",
      "29/11/2026",
      "29/11/2026",
    ]);
    expect(transactions.map((t) => t.amount)).toEqual([-90, -3.3, -11.38, -48, 25.5]);
  });

  it("marks refunds as Hyvitys", async () => {
    const file = fileFromFixture("op-credit-card-sample.csv");
    const transactions = await parseOPCreditCardCsvFile(file);
    const refund = transactions.find((t) => t.amount > 0);

    expect(refund).toMatchObject({
      payee: "RETURN STORE",
      amount: 25.5,
      transactionType: "Hyvitys",
    });
  });
});
