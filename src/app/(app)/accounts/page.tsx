import Link from "next/link";
import { Suspense } from "react";
import { ACCOUNT_TYPES } from "@/lib/account-types";
import { todayInJakarta } from "@/lib/dates";
import { formatRupiah } from "@/lib/money";
import { type Account, listAccounts } from "@/server/accounts";
import { requireUserId } from "@/server/session";
import { withUser } from "@/server/with-user";
import { AccountForm } from "./account-form";
import { ArchiveButton } from "./archive-button";

const summaryClass = "flex min-h-11 cursor-pointer items-center underline";

function ActiveAccount({
  account,
  today,
}: {
  account: Account;
  today: string;
}) {
  const typeLabel = ACCOUNT_TYPES.find(([type]) => type === account.type)?.[1];
  return (
    <li className="flex flex-col gap-1 rounded-lg border p-4">
      <h2 className="wrap-anywhere text-lg">{account.name}</h2>
      <p className="text-muted-foreground">{typeLabel}</p>
      <p className="text-xl tabular-nums">{formatRupiah(account.balance)}</p>
      {account.balance < 0 && (
        <p className="text-destructive">
          Saldo di bawah Rp0. Cek lagi transaksi atau saldo awalnya.
        </p>
      )}
      <details>
        <summary className={summaryClass}>Ubah</summary>
        <div className="flex flex-col gap-4 pt-2">
          <AccountForm
            id={account.id}
            today={today}
            defaults={{
              name: account.name,
              type: account.type,
              openingBalance: formatRupiah(account.openingBalance),
              openingDate: account.openingDate,
            }}
          />
          <ArchiveButton id={account.id} archived={false} />
        </div>
      </details>
    </li>
  );
}

async function Accounts() {
  const userId = await requireUserId();
  const all = await withUser(userId, listAccounts);
  const active = all.filter((a) => !a.archivedAt);
  const archived = all.filter((a) => a.archivedAt);
  const today = todayInJakarta();

  return (
    <>
      {active.length === 0 && <p>Belum ada akun aktif.</p>}
      <ul className="flex flex-col gap-4">
        {active.map((a) => (
          <ActiveAccount key={a.id} account={a} today={today} />
        ))}
      </ul>
      <section className="flex flex-col gap-4">
        <h2 className="text-lg">Tambah akun</h2>
        <AccountForm
          today={today}
          defaults={{
            name: "",
            type: "bank",
            openingBalance: "",
            openingDate: today,
          }}
        />
      </section>
      {archived.length > 0 && (
        <details>
          <summary className={summaryClass}>
            Diarsipkan ({archived.length})
          </summary>
          <ul className="flex flex-col gap-4 pt-2">
            {archived.map((a) => (
              <li
                key={a.id}
                className="flex items-center justify-between gap-4 rounded-lg border p-4"
              >
                <span className="wrap-anywhere">{a.name}</span>
                <ArchiveButton id={a.id} archived />
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

export default function AccountsPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-12">
      <Link className="inline-flex min-h-11 items-center underline" href="/">
        Kembali
      </Link>
      <h1 className="text-2xl">Akun</h1>
      <Suspense fallback={<p>Memuat akun...</p>}>
        <Accounts />
      </Suspense>
    </main>
  );
}
