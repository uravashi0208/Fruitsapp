/**
 * Demo translations (German + Polish) for the seeded database content.
 * Stored on each document as  translations: { de: {…}, pl: {…} }  — see utils/localize.js.
 */
const P = (de, pl) => ({ de, pl });

const categories = {
  fruits: P({ name: 'Obst', description: 'Sonnengereift und saisonal' }, { name: 'Owoce', description: 'Dojrzałe w słońcu i sezonowe' }),
  vegetables: P({ name: 'Gemüse', description: 'Vom Hof auf den Tisch' }, { name: 'Warzywa', description: 'Prosto z pola na stół' }),
  juice: P({ name: 'Säfte', description: 'Kaltgepresst, ohne Zuckerzusatz' }, { name: 'Soki', description: 'Tłoczone na zimno, bez dodatku cukru' }),
  dried: P({ name: 'Trockenobst', description: 'Natürlich süße Snacks' }, { name: 'Suszone', description: 'Naturalnie słodkie przekąski' }),
};

const products = {
  'red-apple': P({ name: 'Roter Apfel', description: 'Knackige, saftige Äpfel, auf dem Höhepunkt der Reife gepflückt. Perfekt zum Snacken, Backen oder für den Salat.' }, { name: 'Czerwone jabłko', description: 'Chrupiące, soczyste jabłka zebrane w szczycie dojrzałości. Idealne na przekąskę, do pieczenia lub sałatki.' }),
  banana: P({ name: 'Bio-Banane', description: 'Cremige Bio-Bananen, natürlich gereift und grünspitzig geliefert, damit sie die ganze Woche halten.' }, { name: 'Banan ekologiczny', description: 'Kremowe banany ekologiczne, dojrzewane naturalnie i dostarczane z zielonymi końcówkami, by wytrzymały cały tydzień.' }),
  strawberry: P({ name: 'Erdbeeren 500 g', description: 'Duftende, rubinrote Erdbeeren von einem Familienbetrieb. Am besten am Tag der Lieferung essen.' }, { name: 'Truskawki 500 g', description: 'Pachnące, rubinowe truskawki z rodzinnej farmy. Najlepsze w dniu dostawy.' }),
  orange: P({ name: 'Navel-Orange', description: 'Kernlose Navel-Orangen, voller Vitamin C und leicht zu schälen.' }, { name: 'Pomarańcza Navel', description: 'Bezpestkowe pomarańcze navel, pełne witaminy C i łatwe do obrania.' }),
  mango: P({ name: 'Alphonso-Mango', description: 'Die Königin der Mangos: buttrig, faserfrei und intensiv aromatisch.' }, { name: 'Mango Alphonso', description: 'Król mango: maślane, bez włókien i intensywnie aromatyczne.' }),
  watermelon: P({ name: 'Wassermelone', description: 'Eine ganze kernlose Wassermelone – kalt, süß und unglaublich erfrischend.' }, { name: 'Arbuz', description: 'Cały bezpestkowy arbuz – zimny, słodki i niesamowicie orzeźwiający.' }),
  carrot: P({ name: 'Bio-Karotten 1 kg', description: 'Süße, knackige Karotten ohne Pestizide. Roh, geröstet oder als Saft ein Genuss.' }, { name: 'Marchewka ekologiczna 1 kg', description: 'Słodka, chrupiąca marchewka uprawiana bez pestycydów. Świetna na surowo, pieczona lub w soku.' }),
  broccoli: P({ name: 'Brokkoli-Röschen', description: 'Feste, tiefgrüne Röschen. Drei Minuten dämpfen – fertig.' }, { name: 'Brokuł', description: 'Zwarte, ciemnozielone różyczki. Wystarczy gotować na parze trzy minuty.' }),
  tomato: P({ name: 'Rispentomaten', description: 'Strauchgereifte Tomaten mit echtem Geschmack – nicht wie aus dem Supermarkt.' }, { name: 'Pomidory gałązkowe', description: 'Pomidory dojrzewane na krzaku z prawdziwym smakiem – nie to co ze supermarketu.' }),
  'bell-pepper': P({ name: 'Bunte Paprika', description: 'Ein Trio aus Rot, Gelb und Grün. Derzeit nicht vorrätig – ab Freitag wieder da.' }, { name: 'Papryka mix', description: 'Trio czerwonej, żółtej i zielonej. Obecnie niedostępna – wraca w piątek.' }),
  spinach: P({ name: 'Babyspinat 250 g', description: 'Zarter, vorgewaschener Babyspinat. Nur noch wenige Beutel übrig.' }, { name: 'Szpinak baby 250 g', description: 'Delikatny, umyty szpinak baby. Zostało tylko kilka opakowań.' }),
  corn: P({ name: 'Zuckermais (2 Kolben)', description: 'Heute Morgen geernteter Zuckermais. Grillen, kochen oder roh essen.' }, { name: 'Kukurydza słodka (2 kolby)', description: 'Słodka kukurydza zebrana dziś rano. Grilluj, gotuj lub jedz na surowo.' }),
  'orange-juice': P({ name: 'Frischer Orangensaft 1 l', description: 'Kaltgepresst aus 100 % Orangen – nichts hinzugefügt, nichts weggenommen.' }, { name: 'Świeży sok pomarańczowy 1 l', description: 'Tłoczony na zimno ze 100 % pomarańczy – nic nie dodano, nic nie ujęto.' }),
  'green-juice': P({ name: 'Grüner Detox-Saft 500 ml', description: 'Spinat, Gurke, Apfel, Zitrone und Ingwer in einer Flasche.' }, { name: 'Zielony sok detox 500 ml', description: 'Szpinak, ogórek, jabłko, cytryna i imbir w jednej butelce.' }),
  raisins: P({ name: 'Sonnengetrocknete Rosinen 300 g', description: 'Pralle, natürlich süße Rosinen ohne Zucker- oder Ölzusatz.' }, { name: 'Rodzynki suszone na słońcu 300 g', description: 'Soczyste, naturalnie słodkie rodzynki bez dodatku cukru i oleju.' }),
  'dried-mango': P({ name: 'Getrocknete Mangoscheiben 200 g', description: 'Weiche, zähe Scheiben sonnengetrockneter Mango. Gefährlich snackbar.' }, { name: 'Suszone plastry mango 200 g', description: 'Miękkie, ciągnące się plastry suszonego na słońcu mango. Niebezpiecznie łatwo je zjeść.' }),
};

const sliders = [
  P({ title: 'Frisch vom Hof, *bis an Ihre Tür*', subtitle: 'Saisonales Obst und Gemüse, heute Morgen gepflückt.', buttonText: 'Jetzt einkaufen' }, { title: 'Świeże z farmy, *pod Twoje drzwi*', subtitle: 'Sezonowe owoce i warzywa zebrane dziś rano.', buttonText: 'Kup teraz' }),
  P({ title: 'Kaltgepresste Säfte', subtitle: 'Kein Zucker. Keine Abkürzungen. Nur Obst.', buttonText: 'Säfte ansehen' }, { title: 'Soki tłoczone na zimno', subtitle: 'Bez cukru. Bez skrótów. Tylko owoce.', buttonText: 'Zobacz soki' }),
  P({ title: 'Kostenloser Versand ab 100 $', subtitle: 'Füllen Sie den Korb – wir tragen ihn.', buttonText: 'Einkauf starten' }, { title: 'Darmowa dostawa od 100 $', subtitle: 'Napełnij koszyk – my go zaniesiemy.', buttonText: 'Zacznij zakupy' }),
];

const testimonials = [
  P({ position: 'Hobbykoch', message: 'Die Tomaten schmecken wie der Garten meiner Großmutter. Ich kaufe mein Gemüse nirgendwo anders mehr.' }, { position: 'Kucharz amator', message: 'Pomidory smakują jak ogród mojej babci. Nie kupuję już warzyw nigdzie indziej.' }),
  P({ position: 'Café-Inhaber', message: 'Zuverlässig, frisch und immer pünktlich. Unsere Gäste schmecken den Unterschied in den Salaten.' }, { position: 'Właściciel kawiarni', message: 'Rzetelnie, świeżo i zawsze na czas. Nasi goście czują różnicę w sałatkach.' }),
  P({ position: 'Vielbeschäftigte Mutter', message: 'Bestellen dauert zwei Minuten und die Kinder essen jetzt tatsächlich Obst.' }, { position: 'Zapracowana mama', message: 'Zamówienie zajmuje dwie minuty, a dzieci naprawdę jedzą teraz owoce.' }),
];

const faqs = [
  P({ question: 'Wie schnell ist die Lieferung?', answer: 'Bestellungen bis 14 Uhr kommen in Warschau am nächsten Tag an, sonst innerhalb von 3–5 Tagen.', category: 'Versand' }, { question: 'Jak szybka jest dostawa?', answer: 'Zamówienia złożone przed 14:00 docierają następnego dnia w Warszawie, w innych miejscach w 3–5 dni.', category: 'Dostawa' }),
  P({ question: 'Ist der Versand kostenlos?', answer: 'Ja – bei jeder Bestellung über 100 $. Sonst kostet er 9,99 $.', category: 'Versand' }, { question: 'Czy dostawa jest darmowa?', answer: 'Tak – przy każdym zamówieniu powyżej 100 $. W przeciwnym razie kosztuje 9,99 $.', category: 'Dostawa' }),
  P({ question: 'Kann ich frische Ware zurückgeben?', answer: 'Wenn etwas nicht stimmt, melden Sie sich innerhalb von 24 Stunden – wir erstatten oder ersetzen es.', category: 'Rückgabe' }, { question: 'Czy mogę zwrócić świeże produkty?', answer: 'Jeśli coś jest nie tak, powiedz nam w ciągu 24 godzin – zwrócimy pieniądze lub wymienimy produkt.', category: 'Zwroty' }),
  P({ question: 'Welche Zahlungsarten akzeptieren Sie?', answer: 'Karten, Apple Pay, Google Pay, PayPal, BLIK und Nachnahme.', category: 'Zahlung' }, { question: 'Jakie metody płatności akceptujecie?', answer: 'Karty, Apple Pay, Google Pay, PayPal, BLIK i płatność przy odbiorze.', category: 'Płatności' }),
  P({ question: 'Sind Ihre Produkte bio?', answer: 'Mit „Bio“ gekennzeichnete Artikel sind zertifiziert; der Rest stammt von kleinen regionalen Höfen.', category: 'Produkte' }, { question: 'Czy Wasze produkty są ekologiczne?', answer: 'Produkty oznaczone „eko” są certyfikowane; reszta pochodzi z małych lokalnych gospodarstw.', category: 'Produkty' }),
];

const blogs = [
  P({ title: 'Saisonal essen: Was im Winter in den Korb gehört', excerpt: 'Wurzelgemüse, Zitrusfrüchte und Kohl sind jetzt am besten.', category: 'Ratgeber' }, { title: 'Jedz sezonowo: co kupować zimą', excerpt: 'Warzywa korzeniowe, cytrusy i kapusta są teraz w najlepszej formie.', category: 'Poradniki' }),
  P({ title: '5 Ideen für eine Tüte Spinat', excerpt: 'Vom Smoothie bis zur Fünf-Minuten-Pastasauce.', category: 'Ratgeber' }, { title: '5 sposobów na paczkę szpinaku', excerpt: 'Od smoothie po sos do makaronu w pięć minut.', category: 'Poradniki' }),
  P({ title: 'Warum kaltgepresster Saft anders schmeckt', excerpt: 'Ohne Hitze bleibt mehr Geschmack – so funktioniert es.', category: 'Ratgeber' }, { title: 'Dlaczego sok tłoczony na zimno smakuje inaczej', excerpt: 'Bez ciepła zostaje więcej smaku – oto jak to działa.', category: 'Poradniki' }),
];

module.exports = { categories, products, sliders, testimonials, faqs, blogs };
