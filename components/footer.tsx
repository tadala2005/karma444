import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Instagram } from "lucide-react";

type SocialName =
  | "WhatsApp"
  | "TikTok"
  | "Instagram"
  | "Pinterest";

const socials: {
  name: SocialName;
  url: string | undefined;
  hosts: string[];
}[] = [
  {
    name: "WhatsApp",
    url: process.env.NEXT_PUBLIC_WHATSAPP_URL,
    hosts: ["wa.me", "whatsapp.com"]
  },
  {
    name: "TikTok",
    url: process.env.NEXT_PUBLIC_TIKTOK_URL,
    hosts: ["tiktok.com"]
  },
  {
    name: "Instagram",
    url: process.env.NEXT_PUBLIC_INSTAGRAM_URL,
    hosts: ["instagram.com"]
  },
  {
    name: "Pinterest",
    url: process.env.NEXT_PUBLIC_PINTEREST_URL,
    hosts: ["pinterest.com", "pin.it"]
  }
];

function socialUrl(
  value: string | undefined,
  hosts: string[]
) {
  if (!value) return null;

  try {
    const url = new URL(value.trim());

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port
    ) {
      return null;
    }

    if (
      !hosts.some(
        host =>
          url.hostname === host ||
          url.hostname.endsWith(`.${host}`)
      )
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

function SocialIcon({ name }: { name: SocialName }) {
  if (name === "Instagram") {
    return <Instagram size={21} aria-hidden="true" />;
  }

  if (name === "WhatsApp") {
    return (
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.496.099-.199.05-.372-.025-.521-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.463 1.065 2.877 1.213 3.075.149.199 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.626.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.377l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.254C2.17 6.45 6.604 2.016 12.055 2.016a9.82 9.82 0 0 1 6.988 2.898 9.82 9.82 0 0 1 2.893 6.993c-.003 5.45-4.437 9.883-9.885 9.883M20.464 3.49A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
      </svg>
    );
  }

  if (name === "TikTok") {
    return (
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M19.589 6.686a4.793 4.793 0 0 1-3.77-4.245V2h-3.445v13.672a2.896 2.896 0 0 1-5.201 1.742 2.896 2.896 0 0 1 3.178-4.51V9.4a6.34 6.34 0 0 0-5.394 10.83A6.34 6.34 0 0 0 15.82 15.67V8.74a8.2 8.2 0 0 0 4.77 1.52V6.815a4.8 4.8 0 0 1-1.001-.129Z" />
      </svg>
    );
  }

  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 0a12 12 0 0 0-4.373 23.177c-.061-.949-.012-2.088.236-3.117l1.545-6.542s-.384-.768-.384-1.905c0-1.783 1.033-3.114 2.32-3.114 1.095 0 1.625.823 1.625 1.808 0 1.102-.702 2.751-1.064 4.279-.302 1.278.64 2.32 1.9 2.32 2.28 0 4.033-2.404 4.033-5.875 0-3.072-2.207-5.219-5.36-5.219-3.652 0-5.795 2.739-5.795 5.57 0 1.103.425 2.286.955 2.929a.384.384 0 0 1 .088.368l-.357 1.452c-.057.234-.185.284-.427.172-1.597-.744-2.595-3.081-2.595-4.958 0-4.035 2.932-7.741 8.454-7.741 4.44 0 7.89 3.164 7.89 7.394 0 4.412-2.782 7.963-6.645 7.963-1.298 0-2.518-.674-2.935-1.469l-.797 3.033c-.289 1.108-1.07 2.497-1.592 3.344A12 12 0 1 0 12 0Z" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">

        <div className="footer-top">
          <div>
            <p className="eyebrow light">
              THE CULTURE DOESN'T WAIT
            </p>

            <h2>
              GOOD THINGS
              <br />
              COME <i>AROUND.</i>
            </h2>
          </div>

          <Link
            className="round-link"
            href="/studio"
            aria-label="Work with Karma Curated"
          >
            <ArrowUpRight size={40} />
          </Link>
        </div>

        <div className="footer-info">

          <div>
            <Link
              className="footer-logo"
              href="/"
              aria-label="Karma Curated homepage"
            >
              <Image
                src="/brand/karma-logo.webp"
                alt="Karma Curated"
                width={480}
                height={296}
                className="footer-brand-image"
                unoptimized
              />
            </Link>

            <p>
              What You Deserve.
              <br />
              Music. Style. People. Malawi.
            </p>
          </div>

          <div>
            <h4>EXPLORE</h4>

            <Link href="/artists">Artists</Link>
            <Link href="/culture">Culture</Link>
            <Link href="/events">Events</Link>
            <Link href="/shop">Merch</Link>
          </div>

          <div>
            <h4>KARMA CURATED</h4>

            <Link href="/studio">Work with us</Link>
            <Link href="/account">My account</Link>
            <Link href="/cart">Your bag</Link>
            <Link href="/order/lookup">Find order</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/policies">
              Delivery and refunds
            </Link>
          </div>

          <div>
            <h4>FOLLOW THE MOVEMENT</h4>

            <p>
              Made for a generation
              <br />
              building its own culture.
            </p>

            <div
              aria-label="Karma Curated social media"
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                marginTop: 18
              }}
            >
              {socials.map(({ name, url, hosts }) => {
                const href = socialUrl(url, hosts);

                if (!href) return null;

                return (
                  <a
                    key={name}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Karma Curated on ${name} (opens in a new tab)`}
                    title={name}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 44,
                      height: 44,
                      margin: 0,
                      color: "#ffffff",
                      border: "1px solid #555",
                      borderRadius: "50%",
                      textDecoration: "none"
                    }}
                  >
                    <SocialIcon name={name} />
                  </a>
                );
              })}
            </div>
          </div>

        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()}{" "}
            KARMA CURATED. ALL RIGHTS RESERVED.
          </span>

          <span>
            BUILT IN MALAWI. MADE FOR EVERYWHERE.
          </span>

          <span>
            WHAT YOU DESERVE ™
          </span>
        </div>

      </div>
    </footer>
  );
}
