import Image from "next/image";

export interface AvatarInisialProps {
  nama?: string | null;
  email?: string | null;
  fotoUrl?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP: Record<
  NonNullable<AvatarInisialProps["size"]>,
  { box: string; text: string; imgSizes: string }
> = {
  xs: { box: "w-5 h-5", text: "text-[10px]", imgSizes: "20px" },
  sm: { box: "w-6 h-6", text: "text-[11px]", imgSizes: "24px" },
  md: { box: "w-10 h-10", text: "text-base", imgSizes: "40px" },
  lg: { box: "w-16 h-16", text: "text-2xl", imgSizes: "64px" },
};

function getInitialChar(nama?: string | null, email?: string | null): string {
  const cleanName = (nama ?? "").trim();
  if (cleanName) {
    const match = cleanName.match(/[A-Za-z0-9]/);
    return (match ? match[0] : cleanName.slice(0, 1)).toUpperCase();
  }
  const cleanEmail = (email ?? "").trim();
  if (cleanEmail) {
    const match = cleanEmail.match(/[A-Za-z0-9]/);
    return (match ? match[0] : cleanEmail.slice(0, 1)).toUpperCase();
  }
  return "P";
}

/**
 * Avatar lingkaran teal Pasa Prelove berisi inisial nama (cadangan inisial email).
 * Bila fotoUrl tersedia, foto tersebut ditampilkan dengan object-cover.
 */
export function AvatarInisial({
  nama,
  email,
  fotoUrl,
  size = "sm",
  className = "",
}: AvatarInisialProps) {
  const cfg = SIZE_MAP[size];
  const initial = getInitialChar(nama, email);
  const altText = nama?.trim() || email?.trim() || "Avatar pengguna";

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full bg-pastel-teal text-brand-700 border border-brand-300/60 font-display font-extrabold overflow-hidden shrink-0 select-none ${cfg.box} ${cfg.text} ${className}`}
      aria-hidden={fotoUrl ? undefined : true}
    >
      {fotoUrl ? (
        <Image
          src={fotoUrl}
          alt={altText}
          fill
          sizes={cfg.imgSizes}
          loading="lazy"
          className="object-cover"
        />
      ) : (
        initial
      )}
    </span>
  );
}
