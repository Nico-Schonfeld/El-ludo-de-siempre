import { GameApp } from "@/components/ludo/game-app";
import {
  GAME_VERSION,
  SITE_DESCRIPTION,
  SITE_NAME,
  getSiteUrl,
} from "@/lib/site";

export default function Home() {
  const siteUrl = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: SITE_NAME,
        url: siteUrl,
        inLanguage: "es",
        description: SITE_DESCRIPTION,
      },
      {
        "@type": "VideoGame",
        name: SITE_NAME,
        alternateName: ["Ludo", "Ludo juego", "Ludo online"],
        url: siteUrl,
        image: `${siteUrl}/og.jpg`,
        description: SITE_DESCRIPTION,
        genre: ["Juego de mesa", "Multijugador"],
        playMode: "MultiPlayer",
        applicationCategory: "GameApplication",
        operatingSystem: "Web",
        inLanguage: "es",
        gamePlatform: ["Web browser", "Android", "iOS", "Windows", "macOS"],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
          availability: "https://schema.org/InStock",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <GameApp version={GAME_VERSION} />
    </>
  );
}
