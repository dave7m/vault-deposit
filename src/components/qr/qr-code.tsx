export function QrCode() {
  return (
    <section className="mx-auto flex w-full max-w-[220px] flex-col items-center rounded-[1.75rem] border border-border bg-white/85 p-5 text-center shadow-[0_18px_40px_rgba(17,17,17,0.08)] backdrop-blur">
      <img
        alt="QR code linking to https://vaultdepositor.vercel.app/"
        className="mt-4 h-44 w-44"
        height={176}
        src="/qr/vault-depositor.svg"
        width={176}
      />
      <p className="mt-3 text-xs leading-5 text-muted">
        https://vaultdepositor.vercel.app/
      </p>
    </section>
  );
}
