import Papa from 'papaparse';
import dayjs from 'dayjs';
import { Transaction } from '../types/transaction';

/**
 * Parses OP Credit Card transaction export files in CSV format.
 *
 * Columns:
 * 0 - Entry date
 * 1 - Value date
 * 2 - Amount
 * 3 - Exchange rate (currency code for EUR purchases, e.g. "EUR")
 * 4 - Description
 * 5 - Payer
 * 6 - Payee
 * 7 - Filing code
 */
export async function parseOPCreditCardCsvFile(file: File): Promise<Transaction[]> {
  return new Promise((resolve, reject) => {
    const transactions: Transaction[] = [];

    Papa.parse(file, {
      delimiter: ';',
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const dataRows = results.data.slice(1) as string[][];

          dataRows.forEach((row: string[]) => {
            const transaction = parseLine(row);
            if (transaction) {
              transactions.push(transaction);
            }
          });

          console.log('OP Credit Card CSV parse results:', transactions);
          resolve(transactions);
        } catch (error) {
          reject(error);
        }
      },
      error: (error) => {
        reject(new Error(`CSV parsing error: ${error.message}`));
      }
    });
  });
}

function parseLine(row: string[]): Transaction | null {
  if (!row || row.length < 7) {
    return null;
  }

  try {
    const valueDate = dayjs(row[1]);
    if (!valueDate.isValid()) {
      return null;
    }

    const amountRaw = String(row[2] ?? '').replace(/\s/g, '').replace(',', '.');
    const amount = parseFloat(amountRaw);
    if (isNaN(amount)) {
      return null;
    }

    const description = (row[4] || '').trim();
    const payee = (row[6] || '').trim() || description;
    if (!payee) {
      return null;
    }

    const payment = new Transaction();
    payment.month = valueDate.month() + 1;
    payment.year = valueDate.year();
    payment.date = valueDate.format('DD/MM/YYYY');
    payment.amount = amount;
    payment.amountEur = amount;
    payment.payee = payee;
    payment.message = description && description !== payee ? description : '';
    payment.transactionType = amount < 0 ? 'Osto' : amount > 0 ? 'Hyvitys' : '';

    return payment;
  } catch (error) {
    console.error('Error parsing OP Credit Card CSV transaction line:', error, row);
    return null;
  }
}
