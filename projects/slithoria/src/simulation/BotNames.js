import { cleanName } from "../progression/Progress.js";
import { Random } from "./Random.js";
/** Shared numbered handles mix with, rather than replace, each localized catalog. */
export const NUMBERED_BOT_NAMES = Object.freeze(Array.from({ length: 32 }, (_, i) => `Snake${100 + (23 + i * 137) % 900}`));
/** Cosmetic handles: short enough for the same twenty-character player label. */
function catalog(solo, prefix, nouns, order = 'before') {
    const words = [...solo.split('|'), ...NUMBERED_BOT_NAMES];
    for (const a of prefix.split('|'))
        for (const n of nouns.split('|'))
            words.push(order === 'after' ? `${n} ${a}` : order === 'joined' ? a + n : `${a} ${n}`);
    return Object.freeze(words);
}
const CATALOG = Object.freeze({
    tr: catalog('Lokum|Limon|Tarçın|Misket|Pofuduk|Zıpır|Kestane|Nane|Çakıl|Boncuk|Şeftali|Çıtır|Susam|Karamel|Köpük|Leblebi|Poyraz|Fıstık|Kivi|Kekik|Kumru|Kırlangıç|Ihlamur|Kaktüs|Kelebek|Mandalina|KardanAdam|Papatya|Gofret|Sütlaç|Yosun|Kıvılcım', 'Parlak|Uykucu|Şen|Çevik|Cesur|Minik|Kıvrak|Tatlı', 'Fındık|Badem|Panda|Kirpi|Koala|Pati|Bulut|Yıldız|Çilek|Tilki|Serçe|Ejder'),
    en: catalog('Sprout|Butterscotch|Marshmallow|Acorn|Biscuit|Taffy|Dumpling|Clover|Mochi|Bubbles|Cinnamon|Pistachio|Doodle|Puddles|Tumbleweed|Snickerdoodle|Jellybean|Saffron|Pickles|Peaches|Dandelion|Stardust|Crumpet|Firefly|Hazelnut|Snowball|Plum|Tangerine|Cupcake|Whiskers|Ripple|Juniper', 'Cozy|Swift|Sunny|Sleepy|Clever|Lucky|Tiny|Bouncy', 'Fox|Koala|Panda|Poppy|Pebble|Bunny|Mango|Maple|Otter|Waffle|Comet|Noodle'),
    ru: catalog('Зефир|Пончик|Карамелька|Ириска|Плюшка|Снежок|Лучик|Искорка|Кнопка|Облачко|Бублик|Пушок|Рыжик|Крошка|Фисташка|Росинка|Мандарин|Топтыжка|Шустрик|Одуванчик|Печенька|Светлячок|Вишенка|Морошка|Ромашка|Капелька|Колобок|Мармелад|Звёздочка|Бусинка|Василёк|Смешинка', 'Лунный|Шустрый|Сонный|Добрый|Ловкий|Тихий|Малый|Звёздный', 'Лис|Кот|Тигр|Енот|Дракон|Ёж|Заяц|Кекс|Шмель|Волк|Барс|Хомяк'),
    de: catalog('Krümel|Wölkchen|Flauschi|Knusper|Pünktchen|Kichererbse|Zimtschnecke|Seifenblase|Funkelchen|Karamell|Kleeblatt|Kokosnuss|Pusteblume|Brombeere|Murmeltier|Wackelpudding|Flitzpiepe|Sonnenblume|Glitzer|Honig|Flocke|Kastanie|Hummel|Marzipan|Schnuppe|Samtpfote|Zuckerstern|Zitrone|Kürbis|Kringel|Fusselsocke|Knöpfchen', 'Mini|Glücks|Kuschel|Wolken|Sternen|Turbo|Zucker|Mond', 'fuchs|panda|otter|hase|bär|tiger|koala|wolf|keks|igel|dachs|drache', 'joined'),
    es: catalog('Chispa|Canela|Burbuja|Bellota|Pelusa|Caramelo|Mandarina|Trébol|Galleta|Bombón|Piruleta|Nube|Miga|Pompón|Churro|Cereza|Avellana|Coco|Bizcocho|Lucero|Burbujeo|Pistacho|Remolino|Brisa|Castaña|Sonajero|Pepita|Girasol|Níspero|Trufa|Arándano|Copito', 'Dulce|Veloz|Feliz|Travieso|Valiente|Pequeño|Soñador|Saltarín', 'Zorro|Koala|Panda|Conejo|Gato|Tigre|Lobo|Oso|Dragón|Colibrí|Búho|Erizo', 'after'),
    fr: catalog('Caramel|Noisette|Biscotte|Praline|Pistache|Pompon|Bulle|Pépite|Câlin|Canelé|Confetti|Mistral|Flocon|Pivoine|Luciole|Brindille|Myrtille|Mirabelle|Brioche|Meringue|Écume|Réglisse|Paillette|Châtaigne|Mimosa|Bambou|Tourbillon|Framboise|Gaufrette|Trèfle|Papillon|Cannelle', 'Doux|Vif|Joyeux|Rêveur|Malin|Vaillant|Petit|Agile', 'Renard|Koala|Panda|Lapin|Tigre|Loup|Ourson|Nuage|Dragon|Merle|Hibou|Chat', 'after'),
    pt: catalog('Pipoca|Paçoca|Brigadeiro|Canela|Faísca|Fofura|Caramelo|Amendoim|Pudim|Bolacha|Migalha|Suspiro|Pitanga|Jabuticaba|Tapioca|Caju|Paçoquinha|Pinguinho|Algodão|Tangerina|Castanha|Confete|Picolé|Jujuba|Pimenta|Sementinha|Maracujá|Fubá|Baunilha|Cocada|Avelã|Purpurina', 'Doce|Veloz|Feliz|Travesso|Valente|Pequeno|Sonhador|Saltitante', 'Raposo|Coala|Panda|Coelho|Tigre|Lobo|Urso|Dragão|Gatinho|Falcão|Tucano|Ouriço', 'after'),
    ja: catalog('だいふく|みたらし|きなこ|おもち|あんみつ|こはく|さくら|こむぎ|ゆず|たんぽぽ|すずらん|どんぐり|もなか|あずき|みかん|わたあめ|こんぺいとう|こまめ|くるみ|すもも|しらたま|あまぐり|かりん|つくし|あおば|しずく|こはる|ふうりん|ほたる|こもれび|おこめ|ひまわり', 'きらきら|ふわふわ|ころころ|ぴょんぴょん|すやすや|わくわく|にこにこ|のんびり', 'きつね|パンダ|こねこ|うさぎ|こぐま|ペンギン|コアラ|たぬき|ハリネズミ|ひつじ|ラッコ|りす', 'joined'),
});
export function botNamesForLocale(locale) { return Object.hasOwn(CATALOG, locale) ? CATALOG[locale] : CATALOG.en; }
/** Unicode-normalized keys prevent duplicates hidden by whitespace, case or controls. */
export function botNameKey(name) { return cleanName(name).normalize('NFKC').toLocaleLowerCase('en-US'); }
function prepareNames(names) {
    const unique = new Map();
    for (const raw of names) {
        if (typeof raw !== 'string' || !raw.replace(/[\s\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ''))
            continue;
        const name = cleanName(raw).normalize('NFKC'), cleaned = cleanName(name), key = botNameKey(cleaned);
        if (!unique.has(key))
            unique.set(key, cleaned);
    }
    return [...unique.values()];
}
/** Independent cosmetic shuffle bag; resets of the physical world do not rewind it. */
export class BotNamePool {
    names = [];
    bag = [];
    signature = '';
    random;
    usedAt = new Map();
    serial = 0;
    constructor(names, seed = 1) { this.random = new Random((seed ^ 0x784bf31d) >>> 0); this.set(names); }
    set(names) {
        const next = prepareNames(names), signature = JSON.stringify(next.map(botNameKey));
        if (signature === this.signature)
            return false;
        this.names = next;
        this.signature = signature;
        this.usedAt.clear();
        this.serial = 0;
        this.refill();
        return true;
    }
    refill() {
        this.bag = [...this.names];
        for (let i = this.bag.length - 1; i > 0; i--) {
            const j = this.random.int(i + 1);
            [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
        }
    }
    next(occupied, identity) {
        const recent = Math.min(48, Math.max(0, this.names.length - 1));
        let selected;
        for (let pass = 0; pass < 2 && !selected; pass++) {
            const index = this.bag.findIndex(name => { const key = botNameKey(name), last = this.usedAt.get(key); return !occupied.has(key) && (last === undefined || this.serial - last > recent); });
            if (index >= 0)
                selected = this.bag.splice(index, 1)[0];
            else if (pass === 0)
                this.refill();
        }
        // Tiny legacy pools can be exhausted by active actors. Use an oldest available
        // name or a bounded-length identity label; never spin or duplicate a live label.
        if (!selected) {
            let oldest = Infinity;
            for (const name of this.names) {
                const key = botNameKey(name), age = this.usedAt.get(key) ?? -1;
                if (!occupied.has(key) && age < oldest) {
                    oldest = age;
                    selected = name;
                }
            }
        }
        if (!selected) {
            let suffix = 0;
            do {
                const end = suffix ? ` ${suffix}` : '';
                selected = Array.from(`Bot ${identity}`).slice(0, 20 - end.length).join('') + end;
                suffix++;
            } while (occupied.has(botNameKey(selected)));
        }
        const key = botNameKey(selected);
        if (this.names.includes(selected))
            this.usedAt.set(key, this.serial);
        this.serial++;
        const index = this.bag.indexOf(selected);
        if (index >= 0)
            this.bag.splice(index, 1);
        return selected;
    }
}
