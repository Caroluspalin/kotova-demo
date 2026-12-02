# Aamun sairastumiset – sijaisten ehdotus kotisiivoukseen

Minidemo siivousyrityksen päivittäiseen työnjohtoon. Kun siivooja ilmoittaa aamulla sairastuneensa, demo näyttää hänen päivän käyntinsä, ehdottaa jokaiselle käynnille sijaiset paremmuusjärjestyksessä perusteluineen ja tekee valmiin viestiluonnoksen asiakkaalle.

**Demo:** https://kotova-demo-gamma.vercel.app

Kaikki tiedot ovat kuvitteellisia. Demossa ei ole kirjautumista, tietokantaa eikä yhteyksiä muihin järjestelmiin.

## Ongelma

Kotisiivouksessa yksi sairastuminen koskee kerralla useaa asiakasta. Korvaajan valintaan vaikuttaa muutakin kuin vapaa aika:

- ehtiikö hän siirtyä edellisestä kohteesta ja seuraavaan
- onko hän käynyt kodissa aiemmin
- onko hänellä kodin avain
- onko kodissa lemmikki, jolle hän on allerginen

Työnjohtajan pitää käydä nämä läpi jokaisen käynnin kohdalla nopeasti aamulla.

## Työnkulku

1. Päivänäkymässä näkyvät siivoojat ja heidän käyntinsä.
2. Työnjohtaja painaa siivoojan kohdalla **Sairastui**. Hänen käyntinsä siirtyvät listaan **Ilman tekijää**.
3. Jokaiselle käynnille näytetään sopivat sijaiset pisteineen ja perusteluineen sekä syyt sille, miksi muut eivät käy.
4. Työnjohtaja valitsee sijaisen. Käynti siirtyy sijaiselle päivänäkymässä, ja asiakkaalle syntyy muokattava viestiluonnos.

### Poikkeustilanteet

- **Sopivaa sijaista ei löydy:** demo näyttää jokaisen siivoojan kohdalla syyn (varattu tai allergia) ja tarjoaa siirtoa toiselle päivälle viestiluonnoksella.
- **Sijaisella ei ole avainta:** demo lisää tehtävän "nouda avain toimistolta". Jos aika ei riitä, se varoittaa ja arvioi myöhästymisen. Arvio näkyy myös asiakkaan viestissä.

Kokeile esimerkiksi merkitsemällä **Aino Laine** sairaaksi. Hänen neljä käyntiään näyttävät eri tilanteet: selvä paras sijainen, allergia ja avaimen nouto, "käynyt ennen" vastaan "sama alue" sekä tilanne, jossa sijaista ei löydy.

## Miten sijaiset pisteytetään

Logiikka on yhdessä puhtaassa funktiossa `suggestSubstitutes` (`src/scoring.ts`). Funktio ei muuta mitään, vaan palauttaa vain tuloksen, joten sitä voi testata ilman käyttöliittymää.

**1. Karsinta.** Siivooja ei käy, jos:
- hän on itse sairaana
- hän on allerginen kodin lemmikille
- hänellä on samaan aikaan toinen käynti
- hän ei ehdi siirtyä edellisestä kohteesta tai seuraavaan

**2. Pisteet** jäljelle jääneille:

| Peruste | Pisteet | Miksi |
|---|---|---|
| Käynyt kodissa ennen | +3 | Asiakas ja koti ovat tuttuja |
| Jo samalla alueella | +2 | Lyhyt siirtymä |
| Avain valmiina | +2 | Ei noutoa |

Lista järjestetään pisteiden mukaan. Tasapelissä järjestys ratkaistaan nimen mukaan, jotta se on aina sama.

Valitut sijaisuudet otetaan huomioon seuraavissa ehdotuksissa, joten samaa ihmistä ei tarjota päällekkäisille käynneille.

## Tekniset valinnat

- **React + TypeScript (Vite)**, ei taustapalvelinta. Tehtävän ydin on päätöslogiikka ja käyttöliittymä, joten palvelin ja tietokanta olisivat vain lisänneet monimutkaisuutta.
- **Esimerkkidata JSON-tiedostossa** (`src/data/day.json`): 6 siivoojaa, 17 asiakasta, 17 käyntiä.
- **Logiikka erillään käyttöliittymästä.** Pisteytys (`scoring.ts`) ja viestit (`messages.ts`) ovat puhtaita funktioita, ja komponentit vain näyttävät niiden tuloksen.
- **Tila yhdessä paikassa** (`App.tsx`): kuka on sairaana, mille käynnille on valittu kuka, ja mitkä käynnit siirretään.
- **Viestissä ei kerrota sairastumisesta.** Se on terveystieto, joten asiakkaalle sanotaan "estynyt".

## Testaus

```bash
npm test
```

Vitest-testit (`src/*.test.ts`), 18 kpl, kattavat:

- **Järjestys:** paras sijainen ja pisteet, "käynyt ennen" voittaa "saman alueen".
- **Karsinta:** sairastunutta ei ehdoteta, allergia, päällekkäinen käynti ja siirtymäaika.
- **Poikkeukset:** sijaista ei löydy (jokaiselle on syy), avain puuttuu ja myöhästymisen arvio.
- **Valintojen vaikutus:** jo valittua sijaista ei tarjota päällekkäiselle käynnille.
- **Viestit:** päivämäärä, arvioitu saapumisaika, siirtoviesti ja se, ettei viestissä mainita sairastumista.

Käyttöliittymän työnkulun testasin käsin selaimessa.

## Yksinkertaistukset ja keskeneräiset asiat

- **Siirtymät on yksinkertaistettu.** Oikeita reittejä ei lasketa: saman alueen sisällä siirtymä on 15 min ja alueiden välillä 30 min.
- **Avaimen nouto** toimiston kautta vie oletuksena 45 min. Jos sijaisella ei ole aamulla aiempaa käyntiä, hänen oletetaan ehtivän hakea avaimen ennen päivän alkua.
- **Yksi päivä, ei tallennusta.** Sivun päivitys palauttaa alkutilan.
- **Viestejä ei lähetetä.** Luonnoksen voi muokata ja kopioida.
- **Seuraavaksi lisäisin:** oikeat matka-ajat, vuoron jakamisen kahdelle sijaiselle, siirtoehdotukseen vapaat ajat seuraaville päiville ja viestien lähetyksen integraation.

## Käynnistys

Vaatii Node.js 22.12+ (tai 20.19+).

```bash
npm install
npm run dev      # kehityspalvelin, osoite tulostuu terminaaliin
npm test         # testit
npm run build    # tuotantoversio dist-kansioon
```

## Rakenne

```
src/
  types.ts                  datamalli
  data/day.json             kuvitteellinen esimerkkidata
  data/index.ts             datan lataus
  scoring.ts                sijaisten pisteytys (puhdas funktio)
  messages.ts               viestiluonnokset (puhtaat funktiot)
  App.tsx                   sovelluksen tila ja päänäkymä
  components/
    DaySchedule.tsx         päivän käynnit ja Sairastui-napit
    UnassignedVisit.tsx     yksi Ilman tekijää -käynti: ehdotukset ja poikkeukset
    MessageDraft.tsx        muokattava viestiluonnos ja kopiointi
```
