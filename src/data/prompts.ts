import type { CuratedPrompt, ThemePackId } from '../types/game.ts';
import { getDailyDiveNumber } from './ocean.ts';
import { EXTRA_PROMPTS } from './extraPrompts.ts';
import { EXPANDED_PROMPTS } from './expandedPrompts.ts';

const BASE_PROMPTS: CuratedPrompt[] = [
  // ==================== SCIENCE & TECH ====================
  {
    id: 'obj-lens',
    text: 'Name an object that has a lens',
    category: 'science_tech',
    hint: 'Optical, medical, everyday, or scientific',
    samplePlankton: 'Camera',
    sampleKrillion: 'Phoropter',
    knownAnswers: {
      plankton: ['camera', 'glasses', 'eyeglasses', 'telescope', 'microscope', 'magnifying glass', 'binoculars', 'phone', 'smartphone', 'sunglasses'],
      too_clever: ['eye', 'human eye', 'eyeball', 'projector', 'contact lens', 'monocle', 'flashlight', 'webcam', 'lighthouse'],
      schooler: ['periscope', 'kaleidoscope', 'opera glasses', 'peephole', 'loupe', 'laser', 'barcode scanner', 'camcorder', 'vr headset'],
      rare: ['endoscope', 'sextant', 'theodolite', 'otoscope', 'ophthalmoscope', 'spectroscope', 'stereoscope', 'rangefinder', 'magic lantern'],
      deep_cut: ['collimator', 'phoropter', 'refractometer', 'heliostat', 'goniometer', 'episcope', 'camera obscura', 'slit lamp', 'fresnel lantern'],
      one_in_a_krillion: ['retinoscope', 'keratometer', 'tachistoscope', 'cystoscope', 'bronchoscope', 'condenser enlarger', 'tachymeter transit'],
    },
  },
  {
    id: 'web-browser',
    text: 'Name a web browser',
    category: 'science_tech',
    hint: 'Current, mobile, or historical',
    samplePlankton: 'Google Chrome',
    sampleKrillion: 'WorldWideWeb',
    knownAnswers: {
      plankton: ['chrome', 'google chrome', 'safari', 'firefox', 'mozilla firefox', 'edge', 'microsoft edge', 'internet explorer', 'opera'],
      too_clever: ['brave', 'duckduckgo', 'tor', 'tor browser', 'arc', 'netscape', 'netscape navigator'],
      schooler: ['vivaldi', 'opera gx', 'chromium', 'samsung internet', 'yandex', 'uc browser', 'mosaic', 'zen', 'zen browser'],
      rare: ['lynx', 'waterfox', 'librewolf', 'pale moon', 'seamonkey', 'konqueror', 'maxthon', 'midori', 'orion', 'epiphany', 'gnome web'],
      deep_cut: ['worldwideweb', 'w3m', 'links', 'elinks', 'qutebrowser', 'dillo', 'camino', 'flock', 'k-meleon', 'icab', 'omniweb', 'ladybird', 'nyxt', 'netsurf'],
      one_in_a_krillion: ['violawww', 'erwise', 'midaswww', 'hotjava', 'amaya', 'arachne', 'browsh', 'luakit', 'beaker browser'],
    },
  },
  {
    id: 'chemical-element',
    text: 'Name a chemical element on the periodic table',
    category: 'science_tech',
    hint: 'Any element from 1 to 118',
    samplePlankton: 'Oxygen',
    sampleKrillion: 'Praseodymium',
    knownAnswers: {
      plankton: ['oxygen', 'hydrogen', 'carbon', 'gold', 'silver', 'iron', 'helium', 'nitrogen', 'sodium', 'copper', 'calcium', 'mercury'],
      too_clever: ['uranium', 'plutonium', 'tungsten', 'krypton', 'bismuth', 'gallium', 'neon', 'titanium', 'platinum', 'cobalt', 'arsenic', 'radon'],
      schooler: ['argon', 'xenon', 'lithium', 'magnesium', 'potassium', 'chlorine', 'sulfur', 'phosphorus', 'nickel', 'zinc', 'tin', 'lead', 'iodine', 'boron', 'silicon'],
      rare: ['rubidium', 'strontium', 'yttrium', 'zirconium', 'niobium', 'molybdenum', 'cadmium', 'indium', 'antimony', 'tellurium', 'cesium', 'barium', 'hafnium', 'tantalum', 'osmium', 'iridium'],
      deep_cut: ['ruthenium', 'rhodium', 'rhenium', 'lanthanum', 'cerium', 'neodymium', 'samarium', 'europium', 'gadolinium', 'terbium', 'holmium', 'erbium', 'thulium', 'ytterbium', 'lutetium', 'astatine', 'francium'],
      one_in_a_krillion: ['praseodymium', 'dysprosium', 'promethium', 'protactinium', 'mendelevium', 'nobelium', 'lawrencium', 'rutherfordium', 'dubnium', 'seaborgium', 'bohrium', 'hassium', 'meitnerium', 'darmstadtium', 'roentgenium', 'copernicium'],
    },
  },
  {
    id: 'programming-lang',
    text: 'Name a programming language',
    category: 'science_tech',
    hint: 'Mainstream, historical, or esoteric',
    samplePlankton: 'Python',
    sampleKrillion: 'Malbolge',
    knownAnswers: {
      plankton: ['python', 'java', 'javascript', 'c', 'c++', 'c#', 'ruby', 'swift', 'php'],
      too_clever: ['rust', 'go', 'golang', 'typescript', 'kotlin', 'cobol', 'fortran', 'scratch', 'assembly', 'sql'],
      schooler: ['perl', 'scala', 'r', 'matlab', 'lua', 'dart', 'elixir', 'haskell', 'pascal', 'basic', 'visual basic', 'objective-c', 'groovy'],
      rare: ['lisp', 'scheme', 'clojure', 'erlang', 'ocaml', 'f#', 'ada', 'prolog', 'smalltalk', 'zig', 'julia', 'nim', 'crystal', 'forth', 'delphi'],
      deep_cut: ['brainfuck', 'apl', 'algol', 'simula', 'eiffel', 'modula-2', 'oberon', 'racket', 'elm', 'purescript', 'idris', 'agda', 'coq', 'odin', 'gleam', 'tcl', 'logo'],
      one_in_a_krillion: ['malbolge', 'befunge', 'intercal', 'whitespace', 'piet', 'snobol', 'bcpl', 'plankalkul', 'mumps', 'futhark', 'pony'],
    },
  },
  {
    id: 'unit-of-measure',
    text: 'Name a unit of measurement',
    category: 'science_tech',
    hint: 'Metric, imperial, scientific, or archaic',
    samplePlankton: 'Meter',
    sampleKrillion: 'Barn',
    knownAnswers: {
      plankton: ['meter', 'metre', 'inch', 'foot', 'feet', 'mile', 'kilometer', 'centimeter', 'pound', 'kilogram', 'gram', 'liter', 'gallon', 'ounce', 'second'],
      too_clever: ['light year', 'light-year', 'parsec', 'fathom', 'league', 'knot', 'kelvin', 'joule', 'watt', 'volt', 'newton', 'cubit', 'stone', 'furlong', 'carat'],
      schooler: ['pascal', 'hertz', 'ampere', 'ohm', 'coulomb', 'lumen', 'decibel', 'acre', 'hectare', 'pint', 'quart', 'yard', 'ton', 'mole', 'candela'],
      rare: ['angstrom', 'bar', 'torr', 'tesla', 'weber', 'henry', 'farad', 'siemens', 'sievert', 'gray', 'becquerel', 'curie', 'erg', 'dyne', 'chain', 'rod', 'bushel', 'dram'],
      deep_cut: ['smoot', 'barleycorn', 'hogshead', 'firkin', 'scruple', 'pennyweight', 'slug', 'kip', 'svedberg', 'debye', 'langley', 'jansky', 'sone'],
      one_in_a_krillion: ['barn', 'shake', 'attoparsec', 'mho', 'biot', 'franklin', 'gilbert', 'maxwell', 'oersted', 'stilb', 'lambert', 'blondel', 'tog', 'denier'],
    },
  },
  {
    id: 'planet-moon',
    text: 'Name a moon in our Solar System',
    category: 'science_tech',
    hint: 'Orbiting any planet or dwarf planet',
    samplePlankton: 'The Moon',
    sampleKrillion: 'Namaka',
    knownAnswers: {
      plankton: ['moon', 'the moon', 'luna', 'europa', 'titan', 'io', 'ganymede', 'phobos', 'deimos'],
      too_clever: ['callisto', 'enceladus', 'triton', 'charon', 'mimas', 'rhea', 'iapetus', 'titania', 'oberon', 'miranda'],
      schooler: ['dione', 'tethys', 'hyperion', 'phoebe', 'ariel', 'umbriel', 'amalthea', 'proteus', 'nereid', 'janus', 'epimetheus'],
      rare: ['pan', 'atlas', 'prometheus', 'pandora', 'calypso', 'telesto', 'helene', 'puck', 'cordelia', 'ophelia', 'larissa', 'galatea', 'despina', 'naiad', 'nix', 'hydra'],
      deep_cut: ['kerberos', 'styx', 'metis', 'adrastea', 'thebe', 'himalia', 'elara', 'pasiphae', 'sinope', 'carme', 'ananke', 'methone', 'daphnis', 'dysnomia', 'hiiaka'],
      one_in_a_krillion: ['namaka', 'vanth', 'weywot', 'actaea', 'ilmare', 'sycorax', 'prospero', 'setebos', 'hippocamp', 'psamathe', 'neso', 'halimede'],
    },
  },
  {
    id: 'workshop-tool',
    text: 'Name a hand tool found in a workshop',
    category: 'science_tech',
    hint: 'Woodworking, metalworking, or mechanical',
    samplePlankton: 'Hammer',
    sampleKrillion: 'Spokeshave',
    knownAnswers: {
      plankton: ['hammer', 'screwdriver', 'wrench', 'pliers', 'saw', 'drill', 'tape measure', 'level', 'chisel', 'file'],
      too_clever: ['allen wrench', 'hex key', 'mallet', 'clamp', 'vise', 'crowbar', 'hacksaw', 'wire stripper', 'ratchet', 'socket wrench'],
      schooler: ['hand plane', 'plane', 'coping saw', 'rasp', 'awl', 'center punch', 'caliper', 'micrometer', 'tin snips', 'bolt cutter', 'pipe wrench'],
      rare: ['spokeshave', 'drawknife', 'brace and bit', 'gimlet', 'mortise gauge', 'marking gauge', 'try square', 'sliding bevel', 'plumb bob', 'reamer', 'feeler gauge'],
      deep_cut: ['adze', 'froe', 'router plane', 'rabbet plane', 'plow plane', 'card scraper', 'burnisher', 'trammel points', 'drift punch', 'basin wrench', 'oilstone'],
      one_in_a_krillion: ['twybil', 'incannel gouge', 'holdfast', 'marlinspike', 'fid', 'cooper croze', 'howel', 'chiv', 'race knife', 'swage block'],
    },
  },
  {
    id: 'cloud-type',
    text: 'Name a type of cloud',
    category: 'science_tech',
    hint: 'Meteorological genus, species, or special cloud',
    samplePlankton: 'Cumulus',
    sampleKrillion: 'Asperitas',
    knownAnswers: {
      plankton: ['cumulus', 'stratus', 'cirrus', 'cumulonimbus', 'nimbus', 'fog'],
      too_clever: ['stratocumulus', 'altocumulus', 'altostratus', 'cirrocumulus', 'cirrostratus', 'nimbostratus'],
      schooler: ['mammatus', 'lenticular', 'anvil cloud', 'shelf cloud', 'wall cloud', 'funnel cloud', 'contrail'],
      rare: ['noctilucent', 'nacreous', 'pileus', 'kelvin-helmholtz', 'morning glory', 'roll cloud', 'pyrocumulus', 'pyrocumulonimbus', 'virga', 'fallstreak'],
      deep_cut: ['asperitas', 'undulatus asperatus', 'fluctus', 'volutus', 'cavum', 'homogenitus', 'flammagenitus', 'velum', 'pannus', 'arcus', 'incus'],
      one_in_a_krillion: ['castellanus', 'fibratus', 'uncinus', 'spissatus', 'floccus', 'nebulosus', 'fractus', 'humilis', 'mediocris', 'congestus', 'lacunosus'],
    },
  },
  {
    id: 'gemstone-mineral',
    text: 'Name a gemstone or mineral',
    category: 'science_tech',
    hint: 'Precious, semi-precious, or geological',
    samplePlankton: 'Diamond',
    sampleKrillion: 'Painite',
    knownAnswers: {
      plankton: ['diamond', 'ruby', 'emerald', 'sapphire', 'quartz', 'amethyst', 'opal', 'pearl', 'topaz', 'jade', 'turquoise'],
      too_clever: ['obsidian', 'garnet', 'aquamarine', 'peridot', 'onyx', 'citrine', 'lapis lazuli', 'malachite', 'pyrite', 'amber', 'moonstone', 'mica'],
      schooler: ['feldspar', 'calcite', 'gypsum', 'talc', 'fluorite', 'apatite', 'corundum', 'beryl', 'tourmaline', 'zircon', 'spinel', 'tanzanite', 'alexandrite', 'agate', 'jasper', 'hematite', 'galena'],
      rare: ['chrysoberyl', 'kunzite', 'morganite', 'rhodochrosite', 'azurite', 'chrysocolla', 'labradorite', 'sunstone', 'amazonite', 'sodalite', 'larimar', 'sugilite', 'charoite', 'iolite', 'kyanite', 'cinnabar'],
      deep_cut: ['benitoite', 'taaffeite', 'musgravite', 'grandidierite', 'jeremejevite', 'poudretteite', 'serendibite', 'red beryl', 'bixbite', 'demantoid', 'tsavorite', 'sphene', 'dioptase', 'wulfenite', 'vanadinite', 'crocoite'],
      one_in_a_krillion: ['painite', 'hibonite', 'kyawthuite', 'pezzottaite', 'hackmanite', 'tugtupite', 'euclase', 'amblygonite', 'scapolite', 'kornerupine', 'sinhalite', 'hambergite', 'phenakite'],
    },
  },
  {
    id: 'constellation',
    text: 'Name a constellation in the night sky',
    category: 'science_tech',
    hint: 'Any of the 88 IAU constellations',
    samplePlankton: 'Orion',
    sampleKrillion: 'Microscopium',
    knownAnswers: {
      plankton: ['orion', 'ursa major', 'ursa minor', 'big dipper', 'little dipper', 'cassiopeia', 'leo', 'scorpius', 'taurus', 'gemini', 'aries', 'libra', 'virgo', 'pisces', 'aquarius', 'capricornus', 'sagittarius', 'cancer'],
      too_clever: ['andromeda', 'pegasus', 'draco', 'cygnus', 'lyra', 'aquila', 'canis major', 'perseus', 'hercules', 'hydra', 'centaurus', 'crux', 'southern cross', 'ophiuchus'],
      schooler: ['bootes', 'canis minor', 'auriga', 'cepheus', 'cetus', 'corona borealis', 'corvus', 'crater', 'delphinus', 'eridanus', 'lepus', 'lupus', 'monoceros', 'phoenix', 'serpens', 'triangulum', 'vela', 'carina', 'puppis'],
      rare: ['antlia', 'apus', 'ara', 'camelopardalis', 'canes venatici', 'columba', 'coma berenices', 'dorado', 'grus', 'indus', 'lacerta', 'leo minor', 'lynx', 'pavo', 'tucana', 'volans', 'vulpecula'],
      deep_cut: ['caelum', 'chamaeleon', 'circinus', 'equuleus', 'fornax', 'horologium', 'mensa', 'musca', 'norma', 'octans', 'pictor', 'pyxis', 'reticulum', 'sagitta', 'sculptor', 'scutum', 'sextans', 'telescopium'],
      one_in_a_krillion: ['microscopium', 'triangulum australe', 'corona australis', 'antlia', 'caelum', 'circinus', 'fornax', 'horologium', 'mensa', 'norma', 'octans', 'pictor', 'pyxis', 'reticulum', 'sculptor', 'telescopium'],
    },
  },

  // ==================== WORLD & HISTORY ====================
  {
    id: 'historical-empire',
    text: 'Name a historical empire',
    category: 'world_history',
    hint: 'Ancient, medieval, or modern',
    samplePlankton: 'Roman Empire',
    sampleKrillion: 'Garamantian Empire',
    knownAnswers: {
      plankton: ['roman', 'roman empire', 'british', 'british empire', 'ottoman', 'ottoman empire', 'mongol', 'mongol empire', 'persian', 'persian empire', 'greek', 'egyptian', 'aztec', 'inca', 'spanish', 'spanish empire'],
      too_clever: ['byzantine', 'byzantine empire', 'holy roman empire', 'austro-hungarian', 'russian empire', 'french empire', 'mali empire', 'ming dynasty', 'han dynasty', 'qing dynasty', 'macedonian'],
      schooler: ['achaemenid', 'sassanid', 'parthian', 'abbasid', 'umayyad', 'mughal', 'maurya', 'gupta', 'chola', 'khmer', 'songhai', 'aksumite', 'carthaginian', 'babylonian', 'assyrian', 'akkadian', 'hittite', 'portuguese empire', 'dutch empire'],
      rare: ['seleucid', 'ptolemaic', 'kushan', 'timurid', 'safavid', 'seljuk', 'mamluk', 'fatimid', 'almohad', 'srivijaya', 'majapahit', 'vijayanagara', 'maratha', 'kanem-bornu', 'benin empire', 'oyo empire', 'polish-lithuanian', 'swedish empire'],
      deep_cut: ['palmyrene', 'nabataean', 'elamite', 'mitanni', 'urartu', 'phrygian', 'lydian', 'dacian', 'goguryeo', 'silla', 'baekje', 'goryeo', 'tangut', 'khitan', 'gokturk', 'khazar', 'tui tonga'],
      one_in_a_krillion: ['garamantian', 'makuria', 'alodia', 'ajuran', 'kilwa', 'mutapa', 'rozvi', 'jolof', 'kaabu', 'hephthalite', 'rouran', 'xiongnu', 'rashtrakuta', 'ahom', 'toungoo', 'funan', 'champa'],
    },
  },
  {
    id: 'world-currency',
    text: 'Name a world currency',
    category: 'world_history',
    hint: 'Current or historical legal tender',
    samplePlankton: 'Dollar',
    sampleKrillion: 'Ngultrum',
    knownAnswers: {
      plankton: ['dollar', 'us dollar', 'euro', 'pound', 'british pound', 'yen', 'yuan', 'peso', 'rupee', 'franc', 'ruble', 'won'],
      too_clever: ['baht', 'dirham', 'riyal', 'krone', 'krona', 'lira', 'shekel', 'rand', 'dinar', 'drachma', 'deutsche mark', 'shilling', 'florin', 'ducat'],
      schooler: ['zloty', 'forint', 'koruna', 'leu', 'lev', 'ringgit', 'rupiah', 'dong', 'taka', 'real', 'sol', 'bolivar', 'quetzal', 'colon', 'guarani', 'naira', 'cedi', 'birr', 'tenge', 'manat', 'dram'],
      rare: ['kuna', 'peseta', 'escudo', 'guilder', 'kip', 'riel', 'kyat', 'tugrik', 'som', 'lari', 'hryvnia', 'kwanza', 'pula', 'kwacha', 'leone', 'denar', 'lek'],
      deep_cut: ['pataca', 'rufiyaa', 'tala', 'vatu', 'kina', 'afghani', 'dobra', 'lilangeni', 'loti', 'nakfa', 'ouguiya', 'ariary', 'metical', 'dalasi', 'gourde', 'lempira'],
      one_in_a_krillion: ['ngultrum', 'paanga', 'somoni', 'stater', 'obol', 'sestertius', 'denarius', 'solidus', 'bezant', 'maravedi', 'thaler', 'pengo'],
    },
  },
  {
    id: 'writing-system',
    text: 'Name a writing system or alphabet',
    category: 'world_history',
    hint: 'Ancient, modern, or constructed',
    samplePlankton: 'Latin alphabet',
    sampleKrillion: 'Tifinagh',
    knownAnswers: {
      plankton: ['latin', 'english', 'roman', 'greek', 'arabic', 'chinese', 'cyrillic', 'hebrew', 'hieroglyphics', 'hieroglyphs', 'braille', 'morse code'],
      too_clever: ['hangul', 'kanji', 'hiragana', 'katakana', 'runes', 'cuneiform', 'sanskrit', 'devanagari', 'phoenician', 'mayan'],
      schooler: ['thai', 'armenian', 'georgian', 'bengali', 'tamil', 'telugu', 'gujarati', 'gurmukhi', 'khmer', 'burmese', 'tibetan', 'mongolian', 'geez', 'cherokee', 'ogham'],
      rare: ['linear b', 'linear a', 'demotic', 'hieratic', 'aramaic', 'syriac', 'coptic', 'glagolitic', 'gothic', 'etruscan', 'elder futhark', 'kannada', 'malayalam', 'sinhala', 'baybayin', 'inuktitut'],
      deep_cut: ['tifinagh', 'nko', 'adlam', 'vai', 'osmanya', 'meroitic', 'thaana', 'brahmi', 'kharosthi', 'siddham', 'kawi', 'lontara', 'nushu', 'tangut', 'manchu', 'orkhon', 'rovas'],
      one_in_a_krillion: ['rongorongo', 'cypriot syllabary', 'ugaritic', 'musnad', 'avestan', 'pahlavi', 'elbasan', 'deseret', 'shavian', 'tengwar', 'ol chiki', 'warang citi', 'meitei mayek'],
    },
  },
  {
    id: 'island-name',
    text: 'Name an island anywhere on Earth',
    category: 'world_history',
    hint: 'Oceanic, river, or lake island',
    samplePlankton: 'Hawaii',
    sampleKrillion: 'Socotra',
    knownAnswers: {
      plankton: ['hawaii', 'greenland', 'iceland', 'madagascar', 'australia', 'great britain', 'ireland', 'cuba', 'jamaica', 'japan', 'manhattan', 'sicily', 'bali'],
      too_clever: ['easter island', 'rapa nui', 'galapagos', 'alcatraz', 'bora bora', 'tahiti', 'fiji', 'tasmania', 'borneo', 'sumatra', 'java', 'new guinea', 'corsica', 'sardinia', 'crete', 'cyprus', 'malta', 'santorini', 'maui', 'oahu'],
      schooler: ['vancouver island', 'long island', 'newfoundland', 'baffin island', 'honshu', 'hokkaido', 'kyushu', 'luzon', 'taiwan', 'sri lanka', 'zanzibar', 'mauritius', 'bermuda', 'aruba', 'barbados', 'ibiza', 'mallorca', 'tenerife', 'madeira', 'rhodes', 'mykonos', 'corfu', 'capri', 'elba'],
      rare: ['svalbard', 'faroe islands', 'orkney', 'shetland', 'skye', 'isle of man', 'gotland', 'bornholm', 'saaremaa', 'sakhalin', 'jeju', 'okinawa', 'sulawesi', 'palawan', 'komodo', 'falklands', 'st helena', 'tristan da cunha', 'pitcairn', 'guam', 'palau'],
      deep_cut: ['socotra', 'kerguelen', 'bouvet island', 'macquarie', 'heard island', 'jan mayen', 'wrangel', 'rockall', 'st kilda', 'sark', 'heligoland', 'rugen', 'hvar', 'pantelleria', 'stromboli', 'lesbos', 'bioko', 'north sentinel'],
      one_in_a_krillion: ['hans island', 'ellesmere', 'manitoulin', 'marajo', 'chiloe', 'clipperton', 'fernando de noronha', 'inaccessible island', 'gough island', 'lord howe', 'kiritimati', 'banaba', 'niihau', 'diomede'],
    },
  },
  {
    id: 'landlocked-country',
    text: 'Name a landlocked country',
    category: 'world_history',
    hint: 'A sovereign country with no ocean coastline',
    samplePlankton: 'Switzerland',
    sampleKrillion: 'Eswatini',
    knownAnswers: {
      plankton: ['switzerland', 'austria', 'nepal', 'mongolia', 'afghanistan', 'bolivia', 'paraguay', 'hungary', 'czechia', 'czech republic'],
      too_clever: ['vatican', 'vatican city', 'liechtenstein', 'luxembourg', 'andorra', 'san marino', 'bhutan', 'uzbekistan', 'kazakhstan', 'ethiopia'],
      schooler: ['slovakia', 'serbia', 'belarus', 'moldova', 'north macedonia', 'kosovo', 'armenia', 'azerbaijan', 'kyrgyzstan', 'tajikistan', 'turkmenistan', 'laos', 'zimbabwe', 'zambia', 'uganda', 'rwanda', 'botswana', 'mali', 'niger', 'chad'],
      rare: ['burundi', 'malawi', 'burkina faso', 'south sudan', 'central african republic'],
      deep_cut: ['lesotho', 'eswatini', 'swaziland'],
      one_in_a_krillion: ['eswatini', 'lesotho', 'burundi'],
    },
  },
  {
    id: 'river-world',
    text: 'Name a river anywhere in the world',
    category: 'world_history',
    hint: 'Major or minor waterway',
    samplePlankton: 'Nile',
    sampleKrillion: 'Okavango',
    knownAnswers: {
      plankton: ['nile', 'amazon', 'mississippi', 'thames', 'seine', 'danube', 'rhine', 'yangtze', 'ganges', 'colorado', 'hudson'],
      too_clever: ['tigris', 'euphrates', 'congo', 'mekong', 'yellow river', 'huang he', 'volga', 'missouri', 'rio grande', 'potomac', 'tiber', 'rubicon', 'jordan'],
      schooler: ['indus', 'brahmaputra', 'niger', 'zambezi', 'limpopo', 'orinoco', 'parana', 'yukon', 'mackenzie', 'st lawrence', 'columbia', 'ohio', 'elbe', 'loire', 'rhone', 'po', 'tagus', 'ebro', 'vistula', 'dnieper', 'ob', 'yenisei', 'lena', 'amur', 'murray'],
      rare: ['okavango', 'senegal', 'volta', 'orange river', 'irrawaddy', 'salween', 'chao phraya', 'godavari', 'krishna', 'narmada', 'amu darya', 'syr darya', 'tarim', 'dniester', 'neva', 'sava', 'tisza', 'arno', 'severn', 'shannon', 'magdalena', 'fraser'],
      deep_cut: ['essequibo', 'tocantins', 'xingu', 'tapajos', 'pilcomayo', 'biobio', 'athabasca', 'kuskokwim', 'susquehanna', 'suwannee', 'kagera', 'ubangi', 'helmand', 'kura', 'daugava', 'guadalquivir'],
      one_in_a_krillion: ['indigirka', 'kolyma', 'anadyr', 'pechora', 'khatanga', 'olenyok', 'shinano', 'fly river', 'sepik', 'kapuas', 'waikato', 'whanganui', 'cooper creek', 'cuanza', 'ruvuma', 'thelon'],
    },
  },
  {
    id: 'famous-monument',
    text: 'Name a famous monument or historic landmark',
    category: 'world_history',
    hint: 'Ancient or modern',
    samplePlankton: 'Eiffel Tower',
    sampleKrillion: 'Göbekli Tepe',
    knownAnswers: {
      plankton: ['eiffel tower', 'statue of liberty', 'pyramids', 'great pyramid', 'colosseum', 'taj mahal', 'great wall', 'great wall of china', 'big ben', 'stonehenge', 'machu picchu', 'mount rushmore', 'golden gate bridge', 'sydney opera house'],
      too_clever: ['petra', 'angkor wat', 'chichen itza', 'christ the redeemer', 'acropolis', 'parthenon', 'leaning tower of pisa', 'sagrada familia', 'notre dame', 'kremlin', 'sphinx', 'hagia sophia', 'brandenburg gate', 'arc de triomphe', 'burj khalifa'],
      schooler: ['alhambra', 'neuschwanstein', 'versailles', 'pompeii', 'teotihuacan', 'tikal', 'borobudur', 'prambanan', 'forbidden city', 'terracotta army', 'potala palace', 'blue mosque', 'dome of the rock', 'trevi fountain', 'pantheon', 'westminster abbey', 'tower of london', 'edinburgh castle', 'space needle', 'cn tower'],
      rare: ['gobekli tepe', 'göbekli tepe', 'newgrange', 'skara brae', 'pont du gard', 'mont-saint-michel', 'carcassonne', 'meteora', 'delphi', 'knossos', 'ephesus', 'persepolis', 'palmyra', 'baalbek', 'jerash', 'abu simbel', 'karnak', 'lalibela', 'great zimbabwe', 'ellora', 'ajanta', 'hampi', 'sigiriya', 'himeji castle'],
      deep_cut: ['nan madol', 'tiwanaku', 'sacsayhuaman', 'chan chan', 'caral', 'palenque', 'monte alban', 'cahokia', 'chaco canyon', 'avebury', 'ggantija', 'paestum', 'leptis magna', 'volubilis', 'registan', 'derbent', 'kizhi'],
      one_in_a_krillion: ['catalhoyuk', 'karahan tepe', 'derinkuyu', 'nemrut dagi', 'hegra', 'shibam', 'kilwa kisiwani', 'loropeni', 'banteay srei', 'rani ki vav', 'dholavira', 'minaret of jam', 'sanxingdui', 'plain of jars'],
    },
  },
  {
    id: 'myth-creature',
    text: 'Name a creature from mythology or folklore',
    category: 'world_history',
    hint: 'From any culture around the world',
    samplePlankton: 'Dragon',
    sampleKrillion: 'Catoblepas',
    knownAnswers: {
      plankton: ['dragon', 'unicorn', 'mermaid', 'phoenix', 'vampire', 'werewolf', 'griffin', 'centaur', 'minotaur', 'pegasus', 'cyclops', 'fairy', 'goblin', 'troll', 'elf', 'bigfoot', 'loch ness monster'],
      too_clever: ['kraken', 'hydra', 'cerberus', 'medusa', 'gorgon', 'sphinx', 'chimera', 'basilisk', 'banshee', 'leprechaun', 'yeti', 'chupacabra', 'wendigo', 'mothman', 'kitsune', 'kappa', 'siren', 'harpy', 'satyr', 'golem', 'djinn', 'valkyrie', 'gargoyle'],
      schooler: ['manticore', 'cockatrice', 'wyvern', 'hippogriff', 'roc', 'thunderbird', 'quetzalcoatl', 'kelpie', 'selkie', 'brownie', 'echidna', 'scylla', 'fenrir', 'jormungandr', 'sleipnir', 'draugr', 'oni', 'tengu', 'tanuki', 'qilin', 'naga', 'garuda', 'rakshasa', 'baba yaga', 'leshy', 'rusalka', 'jackalope'],
      rare: ['baku', 'nue', 'tsuchinoko', 'rokurokubi', 'gashadokuro', 'umibozu', 'amabie', 'pixiu', 'dokkaebi', 'gumiho', 'aswang', 'tikbalang', 'bakunawa', 'bunyip', 'taniwha', 'dullahan', 'nuckelavee', 'tarrasque', 'wolpertinger', 'lindworm', 'krampus', 'huldra', 'vodyanoy', 'strzyga'],
      deep_cut: ['simurgh', 'lamassu', 'pazuzu', 'grootslang', 'tokoloshe', 'amarok', 'akhlut', 'pukwudgie', 'mishipeshu', 'hodag', 'squonk', 'cadejo', 'ahuizotl', 'mapinguari', 'curupira', 'saci', 'pombero'],
      one_in_a_krillion: ['bonnacon', 'catoblepas', 'amphisbaena', 'caladrius', 'aspidochelone', 'hafgufa', 'karkadann', 'bahamut', 'nasnas', 'al-miraj', 'chamrosh', 'dybbuk', 'hippalectryon', 'nguruvilu', 'sasabonsam', 'gandaberunda'],
    },
  },
  {
    id: 'capital-city',
    text: 'Name a national capital city',
    category: 'world_history',
    hint: 'Current capital of any sovereign state',
    samplePlankton: 'Paris',
    sampleKrillion: 'Ngerulmud',
    knownAnswers: {
      plankton: ['paris', 'london', 'tokyo', 'washington', 'washington dc', 'rome', 'berlin', 'madrid', 'beijing', 'moscow', 'ottawa', 'canberra', 'seoul', 'cairo', 'athens', 'mexico city', 'new delhi'],
      too_clever: ['reykjavik', 'dublin', 'lisbon', 'amsterdam', 'brussels', 'vienna', 'prague', 'budapest', 'warsaw', 'stockholm', 'oslo', 'helsinki', 'copenhagen', 'bern', 'bangkok', 'hanoi', 'manila', 'jakarta', 'singapore', 'kuala lumpur', 'nairobi', 'buenos aires', 'brasilia', 'lima', 'bogota', 'santiago', 'havana', 'ankara', 'wellington', 'kathmandu'],
      schooler: ['kyiv', 'bucharest', 'sofia', 'belgrade', 'zagreb', 'ljubljana', 'bratislava', 'tallinn', 'riga', 'vilnius', 'minsk', 'chisinau', 'tirana', 'skopje', 'sarajevo', 'podgorica', 'nicosia', 'valletta', 'vaduz', 'tbilisi', 'yerevan', 'baku', 'astana', 'tashkent', 'ulaanbaatar', 'phnom penh', 'vientiane', 'naypyidaw', 'muscat', 'doha', 'amman', 'beirut', 'rabat', 'algiers', 'tunis', 'addis ababa', 'accra', 'abuja', 'dakar', 'kampala', 'kigali', 'harare', 'lusaka', 'maputo', 'luanda', 'kinshasa', 'quito', 'la paz', 'asuncion', 'montevideo'],
      rare: ['thimphu', 'male', 'bandar seri begawan', 'dili', 'port moresby', 'suva', 'apia', 'nukualofa', 'port vila', 'honiara', 'majuro', 'gaborone', 'windhoek', 'maseru', 'antananarivo', 'port louis', 'victoria', 'lilongwe', 'dodoma', 'juba', 'asmara', 'ndjamena', 'niamey', 'bamako', 'ouagadougou', 'nouakchott', 'banjul', 'conakry', 'freetown', 'monrovia', 'yamoussoukro', 'lome', 'yaounde', 'libreville', 'brazzaville', 'bangui', 'praia', 'belmopan'],
      deep_cut: ['palikir', 'funafuti', 'tarawa', 'yaren', 'gitega', 'mbabane', 'moroni', 'bissau', 'malabo', 'porto-novo', 'roseau', 'basseterre', 'castries', 'kingstown'],
      one_in_a_krillion: ['ngerulmud', 'gitega', 'palikir', 'funafuti', 'yaren', 'tarawa', 'moroni', 'malabo', 'porto-novo'],
    },
  },
  {
    id: 'noble-title',
    text: 'Name a royal or noble title from history',
    category: 'world_history',
    hint: 'From any kingdom, empire, or feudal system',
    samplePlankton: 'King',
    sampleKrillion: 'Voivode',
    knownAnswers: {
      plankton: ['king', 'queen', 'prince', 'princess', 'emperor', 'empress', 'duke', 'duchess', 'lord', 'lady', 'knight', 'baron', 'count', 'earl', 'pharaoh'],
      too_clever: ['tsar', 'czar', 'kaiser', 'sultan', 'shah', 'khan', 'shogun', 'marquis', 'marquess', 'viscount', 'archduke', 'caliph', 'emir', 'sheikh', 'maharaja', 'caesar'],
      schooler: ['baronet', 'daimyo', 'dauphin', 'infante', 'elector', 'grand duke', 'doge', 'consul', 'basileus', 'pasha', 'bey', 'vizier', 'mansa', 'negus', 'tlatoani', 'sapa inca', 'jarl', 'thane', 'laird'],
      rare: ['voivode', 'boyar', 'hetman', 'landgrave', 'margrave', 'burgrave', 'freiherr', 'hidalgo', 'grandee', 'seneschal', 'despot', 'exarch', 'satrap', 'khedive', 'nizam', 'nawab', 'peshwa', 'khagan', 'knyaz', 'stadtholder'],
      deep_cut: ['vidame', 'vavassor', 'mormaer', 'bretwalda', 'aetheling', 'ealdorman', 'tanaiste', 'hersir', 'gonfaloniere', 'podesta', 'sebastokrator', 'kouropalates', 'spahbed', 'atabeg', 'chhatrapati', 'kampaku', 'zupan', 'ban'],
      one_in_a_krillion: ['captal', 'marzban', 'domestikos', 'logothete', 'alaafin', 'kabaka', 'mwami', 'asantehene', 'askia', 'halach uinic', 'ajaw', 'curaca', 'lakan', 'datu', 'ariki'],
    },
  },

  // ==================== NATURE & WILD ====================
  {
    id: 'eats-fish',
    text: 'Name an animal that eats fish',
    category: 'nature_ocean',
    hint: 'Mammal, bird, reptile, amphibian, or marine predator',
    samplePlankton: 'Bear',
    sampleKrillion: 'Gharial',
    knownAnswers: {
      plankton: ['bear', 'grizzly bear', 'polar bear', 'cat', 'shark', 'whale', 'dolphin', 'seal', 'penguin', 'eagle', 'bald eagle', 'pelican', 'otter', 'crocodile', 'alligator', 'human', 'seagull'],
      too_clever: ['orca', 'killer whale', 'sea lion', 'walrus', 'osprey', 'kingfisher', 'heron', 'stork', 'flamingo', 'puffin', 'albatross', 'cormorant', 'raccoon', 'fox', 'mink', 'barracuda', 'tuna', 'squid', 'octopus', 'piranha', 'moray eel'],
      schooler: ['egret', 'crane', 'ibis', 'spoonbill', 'loon', 'grebe', 'gannet', 'booby', 'frigatebird', 'tern', 'merganser', 'anhinga', 'shoebill', 'fishing cat', 'jaguar', 'narwhal', 'beluga', 'porpoise', 'leopard seal', 'caiman', 'snapping turtle', 'bullfrog', 'pike', 'bass', 'catfish', 'gar', 'stingray', 'swordfish', 'marlin', 'anglerfish', 'lionfish'],
      rare: ['gharial', 'false gharial', 'matamata', 'sea krait', 'water monitor', 'fishing spider', 'giant water bug', 'bulldog bat', 'yapok', 'water shrew', 'rakali', 'giant otter', 'baikal seal', 'monk seal', 'vaquita', 'boto', 'irrawaddy dolphin', 'black skimmer', 'hamerkop'],
      deep_cut: ['flat-headed cat', 'otter civet', 'aquatic genet', 'blakiston fish owl', 'pels fishing owl', 'boat-billed heron', 'franciscana', 'tucuxi', 'myotis vivesi', 'dolomedes', 'bobbit worm', 'cone snail', 'mantis shrimp', 'stargazer', 'frogfish'],
      one_in_a_krillion: ['yapok', 'rakali', 'aquatic genet', 'otter civet', 'blakiston fish owl', 'greater bulldog bat', 'conus geographus', 'arapaima', 'payara', 'goliath tigerfish', 'hellbender', 'amphiuma'],
    },
  },
  {
    id: 'deep-sea-creature',
    text: 'Name a deep-sea creature',
    category: 'nature_ocean',
    hint: 'Lives in the Twilight, Midnight, Abyssal, or Hadal zones',
    samplePlankton: 'Anglerfish',
    sampleKrillion: 'Scaly-foot gastropod',
    knownAnswers: {
      plankton: ['anglerfish', 'giant squid', 'blobfish', 'jellyfish', 'octopus', 'shark', 'whale', 'sperm whale', 'krill', 'crab', 'eel', 'lanternfish'],
      too_clever: ['goblin shark', 'vampire squid', 'colossal squid', 'dumbo octopus', 'fangtooth', 'viperfish', 'gulper eel', 'oarfish', 'nautilus', 'coelacanth', 'yeti crab', 'giant isopod', 'japanese spider crab', 'frilled shark', 'greenland shark'],
      schooler: ['barreleye', 'hatchetfish', 'dragonfish', 'cookiecutter shark', 'megamouth shark', 'pelican eel', 'snipe eel', 'hagfish', 'sea pig', 'giant tube worm', 'glass sponge', 'sea spider', 'comb jelly', 'siphonophore', 'bigfin squid', 'magnapinna', 'glass squid', 'firefly squid', 'chimaera', 'ghost shark', 'rattail', 'lancetfish', 'tripod fish', 'snailfish'],
      rare: ['mariana snailfish', 'hadal snailfish', 'scaly-foot gastropod', 'sea pangolin', 'hoff crab', 'pompeii worm', 'osedax', 'zombie worm', 'venus flower basket', 'harp sponge', 'black swallower', 'stoplight loosejaw', 'telescopefish', 'bristlemouth', 'cyclothone', 'atolla jellyfish', 'giant phantom jelly', 'flapjack octopus', 'orange roughy'],
      deep_cut: ['stygiomedusa', 'chiasmodon', 'bathypterois', 'malacosteus', 'alvinella', 'riftia', 'xenophyophore', 'marrus orthocanna', 'ping-pong tree sponge', 'whalefish', 'fanfin seadevil', 'supergiant amphipod', 'alicella gigantea'],
      one_in_a_krillion: ['chrysomallon squamiferum', 'pseudoliparis swirei', 'macropinna microstoma', 'stylophorus', 'spinoloricus', 'hirondellea gigas', 'kiwa tyleri', 'thaumatichthys', 'barbourisia'],
    },
  },
  {
    id: 'tree-species',
    text: 'Name a type of tree',
    category: 'nature_ocean',
    hint: 'Any tree species or genus',
    samplePlankton: 'Oak',
    sampleKrillion: 'Wollemi pine',
    knownAnswers: {
      plankton: ['oak', 'pine', 'maple', 'birch', 'willow', 'palm', 'apple', 'apple tree', 'cherry', 'cherry blossom', 'redwood', 'cedar', 'spruce', 'fir', 'elm', 'ash', 'walnut', 'mahogany'],
      too_clever: ['baobab', 'sequoia', 'banyan', 'ginkgo', 'eucalyptus', 'cypress', 'sycamore', 'aspen', 'poplar', 'beech', 'chestnut', 'hickory', 'magnolia', 'dogwood', 'olive', 'fig', 'teak', 'acacia', 'mangrove', 'joshua tree'],
      schooler: ['hemlock', 'larch', 'yew', 'juniper', 'alder', 'hazel', 'hornbeam', 'linden', 'basswood', 'locust', 'catalpa', 'sassafras', 'tulip tree', 'sweetgum', 'tupelo', 'buckeye', 'rowan', 'hawthorn', 'holly', 'boxwood', 'jacaranda', 'sandalwood', 'ebony', 'rosewood', 'balsa', 'kapok', 'cacao'],
      rare: ['bristlecone pine', 'monkey puzzle', 'araucaria', 'dawn redwood', 'metasequoia', 'hinoki', 'sugi', 'zelkova', 'katsura', 'paulownia', 'osage orange', 'pawpaw', 'persimmon', 'madrone', 'mesquite', 'kauri', 'rimu', 'pohutukawa', 'dragon blood tree', 'mopane', 'marula', 'lignum vitae', 'purpleheart', 'manchineel'],
      deep_cut: ['wollemi pine', 'wollemia', 'huon pine', 'umbrella pine', 'dove tree', 'davidia', 'franklinia', 'parrotia', 'boojum tree', 'coco de mer', 'cannonball tree', 'sausage tree', 'walking palm', 'sandbox tree', 'gympie-gympie', 'upas tree'],
      one_in_a_krillion: ['franklinia alatamaha', 'sciadopitys', 'fitzroya', 'athrotaxis', 'taiwania', 'parasitaxus', 'medusagyne', 'toromiro', 'tahina spectabilis', 'amborella', 'hura crepitans', 'socratea exorrhiza'],
    },
  },
  {
    id: 'bird-species',
    text: 'Name a species of bird',
    category: 'nature_ocean',
    hint: 'Living or extinct',
    samplePlankton: 'Eagle',
    sampleKrillion: 'Hoatzin',
    knownAnswers: {
      plankton: ['eagle', 'robin', 'sparrow', 'pigeon', 'crow', 'owl', 'hawk', 'duck', 'chicken', 'penguin', 'flamingo', 'parrot', 'peacock', 'swan', 'seagull', 'ostrich', 'hummingbird', 'woodpecker', 'cardinal', 'blue jay'],
      too_clever: ['kiwi', 'emu', 'dodo', 'toucan', 'pelican', 'albatross', 'puffin', 'falcon', 'peregrine falcon', 'raven', 'magpie', 'vulture', 'condor', 'stork', 'crane', 'heron', 'kingfisher', 'canary', 'cockatoo', 'macaw', 'cassowary'],
      schooler: ['shoebill', 'secretary bird', 'kakapo', 'kea', 'kookaburra', 'lyrebird', 'bowerbird', 'bird of paradise', 'quetzal', 'hoopoe', 'cuckoo', 'roadrunner', 'mockingbird', 'nightingale', 'oriole', 'tanager', 'warbler', 'chickadee', 'nuthatch', 'waxwing', 'potoo', 'hornbill', 'bee-eater', 'ibis', 'spoonbill', 'avocet', 'oystercatcher', 'rhea', 'moa'],
      rare: ['hoatzin', 'oilbird', 'kagu', 'sunbittern', 'seriema', 'kori bustard', 'limpkin', 'jacana', 'turaco', 'tody', 'pitta', 'manakin', 'cotinga', 'bellbird', 'umbrellabird', 'hornero', 'fairywren', 'takahe', 'weka', 'kokako', 'huia', 'drongo', 'oxpecker', 'dipper', 'wallcreeper', 'lammergeier'],
      deep_cut: ['hooded pitohui', 'pitohui', 'ifrita', 'plains-wanderer', 'cuckoo-roller', 'ibisbill', 'crab-plover', 'sapayoa', 'bearded reedling', 'stitchbird', 'great auk', 'carolina parakeet', 'harpy eagle', 'bateleur', 'picathartes', 'rockfowl'],
      one_in_a_krillion: ['steatornis', 'rhynochetos', 'pedionomus', 'ibidorhyncha', 'sapayoa aenigma', 'tichodroma', 'hylocitrea', 'elachura', 'euryceros', 'helmet vanga', 'bristlehead', 'apostlebird', 'logrunner'],
    },
  },
  {
    id: 'venomous-animal',
    text: 'Name a venomous animal',
    category: 'nature_ocean',
    hint: 'Injects venom via bite, sting, spine, or spur',
    samplePlankton: 'Cobra',
    sampleKrillion: 'Solenodon',
    knownAnswers: {
      plankton: ['cobra', 'rattlesnake', 'viper', 'black widow', 'scorpion', 'jellyfish', 'bee', 'wasp', 'hornet', 'tarantula', 'snake', 'spider', 'stingray', 'king cobra', 'black mamba'],
      too_clever: ['platypus', 'box jellyfish', 'blue-ringed octopus', 'komodo dragon', 'gila monster', 'stonefish', 'lionfish', 'brown recluse', 'funnel-web spider', 'inland taipan', 'copperhead', 'cottonmouth', 'coral snake', 'sea snake', 'fire ant', 'bullet ant', 'centipede', 'cone snail', 'portuguese man o war'],
      schooler: ['slow loris', 'beaded lizard', 'boomslang', 'puff adder', 'gaboon viper', 'fer-de-lance', 'bushmaster', 'krait', 'death adder', 'sidewinder', 'brazilian wandering spider', 'redback spider', 'deathstalker', 'irukandji', 'scorpionfish', 'weeverfish', 'crown-of-thorns starfish', 'tarantula hawk', 'puss caterpillar'],
      rare: ['short-tailed shrew', 'water shrew', 'solenodon', 'vampire bat', 'fang blenny', 'stargazer', 'toadfish', 'flower urchin', 'blue dragon', 'glaucus atlanticus', 'bearded fireworm', 'bloodworm', 'remipede', 'assassin bug', 'lonomia'],
      deep_cut: ['hispaniolan solenodon', 'cuban solenodon', 'meiacanthus', 'xibalbanus', 'stiletto snake', 'atractaspis', 'twig snake', 'thelotornis', 'yamakagashi', 'rhabdophis', 'toxopneustes', 'bruno casque-headed frog'],
      one_in_a_krillion: ['xibalbanus tulumensis', 'aparasphenodon brunoi', 'corythomantis greeningi', 'blarina brevicauda', 'neomys fodiens', 'hermodice carunculata', 'thalassophryne', 'bullrout'],
    },
  },
  {
    id: 'mushroom-fungus',
    text: 'Name a type of mushroom or fungus',
    category: 'nature_ocean',
    hint: 'Edible, medicinal, wild, or toxic',
    samplePlankton: 'Portobello',
    sampleKrillion: 'Bleeding tooth fungus',
    knownAnswers: {
      plankton: ['portobello', 'shiitake', 'button', 'button mushroom', 'white mushroom', 'cremini', 'truffle', 'oyster', 'oyster mushroom', 'morel', 'chanterelle', 'porcini', 'toadstool', 'mold', 'yeast'],
      too_clever: ['enoki', 'maitake', 'lions mane', 'lion’s mane', 'reishi', 'cordyceps', 'death cap', 'fly agaric', 'amanita', 'amanita muscaria', 'psilocybin', 'puffball', 'king oyster', 'wood ear', 'chaga', 'turkey tail', 'matsutake'],
      schooler: ['bolete', 'cep', 'hen of the woods', 'chicken of the woods', 'lobster mushroom', 'black trumpet', 'hedgehog mushroom', 'shimeji', 'nameko', 'shaggy mane', 'inky cap', 'destroying angel', 'jack-o-lantern', 'honey mushroom', 'huitlacoche', 'corn smut', 'ergot', 'stinkhorn', 'earthstar', 'coral fungus'],
      rare: ['bleeding tooth', 'bleeding tooth fungus', 'devils cigar', 'dead mans fingers', 'witchs butter', 'tremella', 'wood blewit', 'parasol mushroom', 'cauliflower mushroom', 'beefsteak fungus', 'dryads saddle', 'birch polypore', 'artists conk', 'agarikon', 'amethyst deceiver', 'indigo milk cap', 'candy cap', 'false morel', 'scarlet elf cup', 'veiled lady', 'octopus stinkhorn'],
      deep_cut: ['hydnellum peckii', 'chorioactis', 'xylaria polymorpha', 'clathrus archeri', 'phallus indusiatus', 'chlorociboria', 'lactarius indigo', 'fistulina hepatica', 'mycena chlorophos', 'panellus stipticus', 'entoloma hochstetteri', 'parrot waxcap', 'ophiocordyceps', 'sarcosoma globosum'],
      one_in_a_krillion: ['chorioactis geaster', 'psathyrella aquatica', 'gliophorus psittacinus', 'astraeus hygrometricus', 'podaxis pistillaris', 'termitomyces', 'fomitopsis officinalis', 'leratiomyces ceres'],
    },
  },
  {
    id: 'flowering-plant',
    text: 'Name a flowering plant',
    category: 'nature_ocean',
    hint: 'Garden flower, wildflower, or exotic bloom',
    samplePlankton: 'Rose',
    sampleKrillion: 'Rafflesia',
    knownAnswers: {
      plankton: ['rose', 'tulip', 'daisy', 'sunflower', 'lily', 'orchid', 'daffodil', 'dandelion', 'lavender', 'marigold', 'carnation', 'violet', 'iris', 'poppy', 'hibiscus', 'jasmine', 'lotus', 'peony', 'hydrangea', 'chrysanthemum'],
      too_clever: ['venus flytrap', 'corpse flower', 'bird of paradise', 'snapdragon', 'bluebell', 'buttercup', 'pansy', 'petunia', 'begonia', 'geranium', 'azalea', 'rhododendron', 'camellia', 'magnolia', 'gardenia', 'lilac', 'wisteria', 'honeysuckle', 'morning glory', 'zinnia', 'dahlia', 'crocus', 'hyacinth', 'snowdrop', 'forget-me-not', 'edelweiss', 'poinsettia'],
      schooler: ['anemone', 'ranunculus', 'delphinium', 'foxglove', 'lupine', 'hollyhock', 'sweet pea', 'cosmos', 'calendula', 'nasturtium', 'freesia', 'gladiolus', 'amaryllis', 'calla lily', 'plumeria', 'bougainvillea', 'oleander', 'clematis', 'passionflower', 'bleeding heart', 'columbine', 'primrose', 'heather', 'echinacea', 'yarrow', 'goldenrod', 'milkweed', 'cornflower', 'borage', 'chamomile', 'protea', 'banksia', 'anthurium'],
      rare: ['rafflesia', 'titan arum', 'ghost orchid', 'black bat flower', 'jade vine', 'middlemist red', 'kadupul', 'pitcher plant', 'nepenthes', 'sundew', 'butterwort', 'bladderwort', 'cobra lily', 'mimosa pudica', 'hellebore', 'wolfsbane', 'belladonna', 'mandrake', 'datura', 'brugmansia', 'bloodroot', 'trillium', 'ladys slipper', 'ghost pipe', 'monotropa'],
      deep_cut: ['hydnora africana', 'strongylodon', 'tacca chantrieri', 'sturt desert pea', 'fritillaria', 'meconopsis', 'pulsatilla', 'nigella', 'scabiosa', 'kniphofia', 'higanbana', 'gloriosa', 'toad lily', 'epimedium', 'pulmonaria', 'echium', 'puya raimondii', 'silversword'],
      one_in_a_krillion: ['rhizanthella gardneri', 'coryanthes', 'dracula simia', 'caleana major', 'ophrys apifera', 'psychotria elata', 'impatiens psittacina', 'wolffia', 'espeletia', 'dendrosenecio', 'romneya'],
    },
  },
  {
    id: 'dog-breed',
    text: 'Name a breed of dog',
    category: 'nature_ocean',
    hint: 'Recognized breed or landrace',
    samplePlankton: 'Golden Retriever',
    sampleKrillion: 'Lundehund',
    knownAnswers: {
      plankton: ['golden retriever', 'labrador', 'labrador retriever', 'german shepherd', 'poodle', 'bulldog', 'beagle', 'chihuahua', 'pug', 'husky', 'siberian husky', 'dachshund', 'corgi', 'dalmatian', 'boxer', 'rottweiler', 'pitbull', 'shih tzu', 'border collie', 'yorkshire terrier'],
      too_clever: ['shiba inu', 'samoyed', 'pomeranian', 'doberman', 'great dane', 'greyhound', 'french bulldog', 'australian shepherd', 'bernese mountain dog', 'st bernard', 'saint bernard', 'chow chow', 'akita', 'malamute', 'cocker spaniel', 'jack russell', 'maltese', 'bichon frise', 'mastiff', 'newfoundland', 'bloodhound', 'basset hound', 'whippet', 'weimaraner', 'vizsla', 'shar pei', 'basenji', 'borzoi', 'afghan hound'],
      schooler: ['irish wolfhound', 'scottish terrier', 'westie', 'airedale', 'bull terrier', 'boston terrier', 'schnauzer', 'cavalier king charles spaniel', 'papillon', 'pekingese', 'lhasa apso', 'havanese', 'italian greyhound', 'saluki', 'rhodesian ridgeback', 'irish setter', 'brittany', 'shetland sheepdog', 'old english sheepdog', 'belgian malinois', 'cane corso', 'great pyrenees', 'leonberger', 'tibetan mastiff', 'komondor', 'puli', 'keeshond', 'norwegian elkhound', 'xoloitzcuintli', 'chinese crested', 'pharaoh hound'],
      rare: ['azawakh', 'sloughi', 'scottish deerhound', 'otterhound', 'plott hound', 'thai ridgeback', 'canaan dog', 'carolina dog', 'korean jindo', 'kai ken', 'kishu', 'shikoku', 'tosa inu', 'coton de tulear', 'lowchen', 'schipperke', 'affenpinscher', 'brussels griffon', 'bedlington terrier', 'dandie dinmont', 'kerry blue terrier', 'sealyham terrier', 'cesky terrier'],
      deep_cut: ['norwegian lundehund', 'lundehund', 'lagotto romagnolo', 'barbet', 'wetterhoun', 'kooikerhondje', 'stabyhoun', 'pudelpointer', 'spinone italiano', 'bracco italiano', 'bergamasco', 'briard', 'beauceron', 'kuvasz', 'mudi', 'pumi', 'kangal', 'boerboel', 'fila brasileiro', 'hovawart', 'eurasier', 'swedish vallhund', 'chinook'],
      one_in_a_krillion: ['telomian', 'phu quoc ridgeback', 'kintamani', 'mudhol hound', 'rajapalayam', 'chippiparai', 'taigan', 'armenian gampr', 'karakachan', 'alopekis', 'cirneco dell etna', 'cimarron uruguayo', 'turnspit dog', 'salish wool dog'],
    },
  },
  {
    id: 'volcano-name',
    text: 'Name a volcano on Earth',
    category: 'nature_ocean',
    hint: 'Active, dormant, or extinct',
    samplePlankton: 'Mount Vesuvius',
    sampleKrillion: 'Ol Doinyo Lengai',
    knownAnswers: {
      plankton: ['vesuvius', 'mount vesuvius', 'mount fuji', 'fuji', 'mount st helens', 'st helens', 'krakatoa', 'etna', 'mount etna', 'yellowstone', 'kilauea', 'mauna loa'],
      too_clever: ['eyjafjallajokull', 'kilimanjaro', 'mount kilimanjaro', 'rainier', 'mount rainier', 'stromboli', 'mauna kea', 'pinatubo', 'mount pinatubo', 'tambora', 'mount tambora', 'popocatepetl', 'cotopaxi', 'santorini', 'thera', 'mount shasta', 'mount hood'],
      schooler: ['mount pelee', 'soufriere', 'paricutin', 'pico de orizaba', 'arenal', 'fuego', 'chimborazo', 'nevado del ruiz', 'villarrica', 'ojos del salado', 'erebus', 'mount erebus', 'nyiragongo', 'erta ale', 'teide', 'hekla', 'katla', 'laki', 'fagradalsfjall', 'campi flegrei', 'sakurajima', 'mount aso', 'taal', 'mayon', 'merapi', 'bromo', 'rinjani', 'lake toba', 'ruapehu', 'hunga tonga', 'haleakala', 'novarupta', 'ararat', 'damavand', 'elbrus'],
      rare: ['ol doinyo lengai', 'dallol', 'nabro', 'karthala', 'piton de la fournaise', 'mount cameroon', 'beerenberg', 'surtsey', 'eldfell', 'snaefellsjokull', 'marsili', 'nisyros', 'barren island', 'paektu', 'hallasan', 'nishinoshima', 'kawah ijen', 'sinabung', 'yasur', 'rabaul', 'axial seamount'],
      deep_cut: ['kamaehuakanaloa', 'loihi', 'kick em jenny', 'mount sidley', 'mawson peak', 'ambrym', 'kavachi', 'huaynaputina', 'cerro negro', 'santiaguito', 'reventador', 'llaima', 'chaiten', 'lascar', 'sabancaya', 'el chichon', 'ulawun', 'bagana', 'klyuchevskaya sopka', 'shiveluch', 'tolbachik'],
      one_in_a_krillion: ['ol doinyo lengai', 'ferdinandea', 'kolumbo', 'harrat lunayyir', 'bogoslof', 'kasatochi', 'sarychev', 'raikoke', 'beerenberg', 'mawson peak', 'mount takahe'],
    },
  },
  {
    id: 'cheese-variety',
    text: 'Name a type of cheese',
    category: 'nature_ocean',
    hint: 'From any country or milk type',
    samplePlankton: 'Cheddar',
    sampleKrillion: 'Casu Martzu',
    knownAnswers: {
      plankton: ['cheddar', 'mozzarella', 'parmesan', 'swiss', 'brie', 'gouda', 'feta', 'american', 'provolone', 'blue cheese', 'ricotta', 'cream cheese', 'cottage cheese', 'monterey jack', 'pepper jack', 'colby'],
      too_clever: ['gruyere', 'camembert', 'gorgonzola', 'roquefort', 'manchego', 'asiago', 'havarti', 'muenster', 'edam', 'fontina', 'mascarpone', 'burrata', 'halloumi', 'paneer', 'stilton', 'emmental', 'pecorino', 'limburger', 'chevre', 'jarlsberg'],
      schooler: ['comte', 'taleggio', 'raclette', 'reblochon', 'epoisses', 'boursin', 'port salut', 'mimolette', 'cantal', 'beaufort', 'ossau-iraty', 'morbier', 'appenzeller', 'tete de moine', 'wensleydale', 'red leicester', 'double gloucester', 'cheshire', 'caerphilly', 'stinking bishop', 'scamorza', 'grana padano', 'cabrales', 'idiazabal', 'kasseri', 'kefalotyri', 'labneh', 'kashkaval', 'bryndza', 'oscypek', 'sulguni', 'brunost', 'gjetost', 'oaxaca', 'cotija', 'queso fresco', 'panela'],
      rare: ['casu martzu', 'pule', 'milbenkase', 'gamalost', 'pultost', 'vasterbottensost', 'leipajuusto', 'leyden', 'herve', 'banon', 'brocciu', 'langres', 'livarot', 'pont-leveque', 'saint-nectaire', 'salers', 'shropshire blue', 'cornish yarg', 'lanark blue', 'serra da estrela', 'torta del casar', 'chhurpi'],
      deep_cut: ['bitto', 'strachitunt', 'puzzone di moena', 'formaggio di fossa', 'vastedda', 'gamoneu', 'afuegal pitu', 'flor de guia', 'payoyo', 'caboc', 'crowdie', 'schabziger', 'sapsago', 'letivaz', 'humboldt fog', 'cougar gold', 'wagasi', 'jameed', 'shanklish'],
      one_in_a_krillion: ['casu martzu', 'milbenkase', 'gamalost', 'strachitunt', 'puzzone di moena', 'piacentinu ennese', 'sapsago', 'schabziger', 'wagasi', 'divle obruk', 'tenili', 'dambalkhacho', 'rubing', 'bandel', 'kesong puti'],
    },
  },

  // ==================== CULTURE & EVERYDAY ====================
  {
    id: 'typeface-font',
    text: 'Name a typeface or font',
    category: 'culture_everyday',
    hint: 'Classic, digital, or print typeface',
    samplePlankton: 'Times New Roman',
    sampleKrillion: 'Mrs Eaves',
    knownAnswers: {
      plankton: ['times new roman', 'arial', 'comic sans', 'helvetica', 'calibri', 'georgia', 'courier', 'courier new', 'verdana', 'impact', 'papyrus', 'wingdings'],
      too_clever: ['garamond', 'futura', 'cambria', 'tahoma', 'trebuchet', 'roboto', 'inter', 'open sans', 'montserrat', 'lato', 'century gothic', 'palatino', 'copperplate', 'consolas', 'monaco'],
      schooler: ['baskerville', 'bodoni', 'didot', 'caslon', 'gill sans', 'avenir', 'proxima nova', 'gotham', 'myriad', 'frutiger', 'univers', 'optima', 'rockwell', 'clarendon', 'cooper black', 'franklin gothic', 'akzidenz-grotesk', 'din', 'eurostile', 'bookman', 'minion', 'sabon', 'bembo', 'trajan', 'fira code', 'jetbrains mono', 'playfair display', 'poppins', 'segoe ui', 'aptos'],
      rare: ['bell centennial', 'highway gothic', 'clearview', 'johnston', 'transport', 'ff meta', 'ff scala', 'fedra', 'arnhem', 'quadraat', 'kabel', 'souvenir', 'benguiat', 'lubalin graph', 'friz quadrata', 'neutraface', 'circular', 'graphik', 'sohne', 'apercu', 'fraunces', 'iosevka', 'berkeley mono', 'pragmatapro'],
      deep_cut: ['mrs eaves', 'albertus', 'antique olive', 'arnold bocklin', 'centaur', 'cochin', 'electra', 'fairfield', 'fette fraktur', 'fournier', 'galliard', 'granjon', 'janson', 'joanna', 'lexicon', 'melior', 'ocr-a', 'parisine', 'peignot', 'plantin', 'poliphilus', 'rotis', 'scotch roman', 'stymie', 'trinite', 'vendome', 'walbaum'],
      one_in_a_krillion: ['bell centennial', 'mrs eaves', 'trinite', 'lexicon', 'peignot', 'parisine', 'fette fraktur', 'poliphilus', 'walbaum', 'blado', 'beowolf', 'template gothic', 'dead history', 'pragmatapro'],
    },
  },
  {
    id: 'pasta-shape',
    text: 'Name a type of pasta',
    category: 'culture_everyday',
    hint: 'Italian or regional pasta shape',
    samplePlankton: 'Spaghetti',
    sampleKrillion: 'Su Filindeu',
    knownAnswers: {
      plankton: ['spaghetti', 'macaroni', 'penne', 'fettuccine', 'lasagna', 'ravioli', 'linguine', 'rigatoni', 'rotini', 'fusilli', 'farfalle', 'bow tie', 'tortellini', 'angel hair', 'ziti', 'gnocchi', 'orzo'],
      too_clever: ['capellini', 'bucatini', 'pappardelle', 'tagliatelle', 'orecchiette', 'cavatappi', 'campanelle', 'conchiglie', 'cannelloni', 'manicotti', 'vermicelli', 'ditalini', 'gemelli', 'radiatori', 'rotelle', 'stelline', 'pastina', 'acini di pepe', 'cavatelli', 'agnolotti', 'fregola'],
      schooler: ['paccheri', 'mezze maniche', 'calamarata', 'casarecce', 'strozzapreti', 'trofie', 'pici', 'bigoli', 'tonnarelli', 'chitarra', 'mafaldine', 'tajarin', 'pizzoccheri', 'garganelli', 'malloreddus', 'culurgiones', 'mezzaluna', 'cappelletti', 'pansoti', 'bavette', 'mostaccioli', 'lumache', 'fiori', 'anelli', 'maltagliati', 'fazzoletti', 'scialatielli', 'cascatelli', 'gigli', 'trottole'],
      rare: ['su filindeu', 'filindeu', 'lorighittas', 'corzetti', 'testaroli', 'busiate', 'fileja', 'creste di galli', 'gramigna', 'foglie d ulivo', 'occhi di lupo', 'strangozzi', 'umbricelli', 'passatelli', 'casoncelli', 'marubini', 'anolini', 'gnudi', 'strangolapreti', 'capunti', 'cicatelli', 'tria'],
      deep_cut: ['cjarsons', 'blecs', 'panigacci', 'tordelli', 'schlutzkrapfen', 'maccheroncini di campofilone', 'sagne ncannulate', 'minchiareddi', 'raschiatelli', 'cecatelli', 'strascinati', 'fisarmoniche', 'dischi volanti', 'bombolotti', 'tufoli', 'chifferi'],
      one_in_a_krillion: ['su filindeu', 'lorighittas', 'cjarsons', 'blecs', 'panigacci', 'maccheroncini di campofilone', 'sagne ncannulate', 'minchiareddi', 'raschiatelli', 'schlutzkrapfen', 'corzetti'],
    },
  },
  {
    id: 'string-instrument',
    text: 'Name a musical instrument with strings',
    category: 'culture_everyday',
    hint: 'Bowed, plucked, or struck',
    samplePlankton: 'Guitar',
    sampleKrillion: 'Tromba marina',
    knownAnswers: {
      plankton: ['guitar', 'violin', 'piano', 'cello', 'harp', 'bass', 'ukulele', 'banjo', 'viola', 'double bass', 'electric guitar'],
      too_clever: ['mandolin', 'sitar', 'harpsichord', 'lute', 'fiddle', 'dulcimer', 'zither', 'balalaika', 'koto', 'erhu', 'autoharp', 'lyre', 'bouzouki', 'hurdy-gurdy', 'hurdy gurdy', 'clavichord'],
      schooler: ['oud', 'shamisen', 'pipa', 'guzheng', 'guqin', 'sarod', 'sarangi', 'veena', 'tanpura', 'santoor', 'cimbalom', 'charango', 'cuatro', 'vihuela', 'guitarron', 'cavaquinho', 'theorbo', 'viola da gamba', 'rebec', 'psaltery', 'kora', 'berimbau', 'domra', 'bandura', 'kantele', 'pedal steel', 'dobro', 'chapman stick', 'morin khuur', 'gayageum', 'dan bau', 'saz', 'qanun', 'tar', 'rubab', 'dombra'],
      rare: ['nyckelharpa', 'hardanger fiddle', 'crwth', 'viola damore', 'baryton', 'arpeggione', 'octobass', 'tromba marina', 'aeolian harp', 'chitarrone', 'archlute', 'cittern', 'bandora', 'timple', 'tamburitza', 'gadulka', 'gusle', 'cifteli', 'kamancheh', 'komuz', 'kobyz', 'begena', 'krar', 'masinko', 'valiha', 'sape', 'sasando', 'biwa', 'sanshin'],
      deep_cut: ['jouhikko', 'langeleik', 'talharpa', 'scheitholt', 'epinette des vosges', 'torban', 'colascione', 'chitarra battente', 'topshuur', 'igil', 'dramyin', 'rudra veena', 'ravanahatha', 'saung-gauk', 'kudyapi', 'tonkori', 'ichigenkin', 'ajaeng', 'konghou', 'yueqin', 'mvet', 'inanga', 'harpejji', 'yaybahar'],
      one_in_a_krillion: ['tromba marina', 'arpeggione', 'baryton', 'octobass', 'scheitholt', 'talharpa', 'jouhikko', 'orpheoreon', 'byzaanchy', 'saung-gauk', 'tonkori', 'ichigenkin', 'yaybahar', 'epigonion'],
    },
  },
  {
    id: 'board-game',
    text: 'Name a board game',
    category: 'culture_everyday',
    hint: 'Classic, modern tabletop, or traditional',
    samplePlankton: 'Monopoly',
    sampleKrillion: 'Hnefatafl',
    knownAnswers: {
      plankton: ['monopoly', 'chess', 'checkers', 'scrabble', 'clue', 'cluedo', 'risk', 'catan', 'settlers of catan', 'sorry', 'game of life', 'battleship', 'candyland', 'snakes and ladders', 'chutes and ladders', 'connect four', 'trivial pursuit', 'operation', 'jenga', 'yahtzee'],
      too_clever: ['go', 'backgammon', 'mahjong', 'mancala', 'othello', 'reversi', 'ticket to ride', 'pandemic', 'carcassonne', 'wingspan', 'azul', 'codenames', 'dixit', 'splendor', 'stratego', 'parcheesi', 'ludo', 'chinese checkers', 'mousetrap', 'boggle', 'rummikub', 'mastermind', 'guess who'],
      schooler: ['shogi', 'xiangqi', 'pachisi', 'senet', 'royal game of ur', 'nine mens morris', 'cribbage', 'carrom', 'crokinole', 'terraforming mars', 'gloomhaven', 'root', 'scythe', 'brass', 'spirit island', 'ark nova', 'dune imperium', 'everdell', 'viticulture', 'agricola', 'puerto rico', 'power grid', '7 wonders', 'dominion', 'small world', 'king of tokyo', 'mysterium', 'patchwork', 'cascadia', 'twilight imperium', 'twilight struggle', 'diplomacy', 'acquire', 'cosmic encounter', 'hive', 'santorini', 'onitama', 'tak', 'blokus', 'quoridor', 'abalone'],
      rare: ['hnefatafl', 'tafl', 'tablut', 'latrunculi', 'mehen', 'hounds and jackals', 'chaturanga', 'shatranj', 'makruk', 'janggi', 'patolli', 'bagh-chal', 'fanorona', 'oware', 'bao', 'omweso', 'congklak', 'pallanguzhi', 'togyz kumalak', 'alquerque', 'konane', 'mu torere', 'surakarta', 'gomoku', 'renju', 'twixt', 'havannah', 'arimaa', 'yinsh', 'dvonn', 'zertz', 'gipf', 'shobu', 'pax pamir', 'food chain magnate', 'hansa teutonica', 'tigris and euphrates', 'el grande', 'gaia project', 'barrage', 'campaign for north africa'],
      deep_cut: ['sittuyin', 'puluc', 'yote', 'zamma', 'chu shogi', 'dobutsu shogi', 'yavalath', 'khet', 'tzaar', 'lyngk', 'roads and boats', 'antiquity', 'john company', 'sekigahara', 'here i stand', '1830', 'daldos', 'sahkku', 'hyena chase', 'fidchell', 'brandubh'],
      one_in_a_krillion: ['sahkku', 'daldos', 'dablot prejjesne', 'alea evangelii', 'tawlbwrdd', 'gwyddbwyll', 'mu torere', 'surakarta', 'fanorona', 'mehen', 'duodecim scripta', 'petteia', 'shisima', 'aadu puli aattam', 'taikyoku shogi'],
    },
  },
  {
    id: 'fabric-textile',
    text: 'Name a type of fabric or textile',
    category: 'culture_everyday',
    hint: 'Natural, woven, synthetic, or traditional',
    samplePlankton: 'Cotton',
    sampleKrillion: 'Bombazine',
    knownAnswers: {
      plankton: ['cotton', 'silk', 'wool', 'polyester', 'denim', 'linen', 'velvet', 'satin', 'leather', 'nylon', 'fleece', 'lace', 'spandex', 'flannel', 'cashmere'],
      too_clever: ['corduroy', 'tweed', 'suede', 'chiffon', 'tulle', 'rayon', 'viscose', 'acrylic', 'lycra', 'canvas', 'burlap', 'felt', 'terrycloth', 'jersey', 'hemp', 'mohair', 'angora', 'alpaca', 'merino', 'gore-tex', 'neoprene', 'kevlar'],
      schooler: ['organza', 'taffeta', 'brocade', 'damask', 'jacquard', 'gabardine', 'twill', 'poplin', 'oxford', 'chambray', 'gingham', 'seersucker', 'muslin', 'calico', 'gauze', 'voile', 'batiste', 'cambric', 'percale', 'sateen', 'chenille', 'velour', 'boucle', 'herringbone', 'houndstooth', 'tartan', 'modal', 'lyocell', 'tencel', 'ripstop', 'jute', 'ramie', 'vicuna', 'pashmina', 'shantung', 'dupioni', 'charmeuse', 'crepe', 'georgette', 'baize', 'buckram', 'crinoline', 'chintz', 'toile', 'moleskin', 'serge', 'kente', 'ikat', 'batik'],
      rare: ['bombazine', 'barathea', 'cavalry twill', 'whipcord', 'bedford cord', 'hopsack', 'grenadine', 'foulard', 'etamine', 'marquisette', 'tarlatan', 'osnaburg', 'huckaback', 'dimity', 'nainsook', 'jamdani', 'khadi', 'patola', 'muga', 'chirimen', 'tsumugi', 'kasuri', 'pina', 'abaca', 'songket', 'qiviut', 'shahtoosh', 'byssus', 'sea silk', 'lotus silk', 'loden', 'melton', 'fustian', 'viyella', 'matelasse', 'bogolanfini', 'tapa', 'barkcloth', 'ventile', 'dyneema'],
      deep_cut: ['xiangyunsha', 'bashofu', 'tnalak', 'kesi', 'samite', 'lampas', 'sarcenet', 'sendal', 'baudekin', 'grogram', 'paduasoy', 'lutestring', 'camlet', 'calamanco', 'shalloon', 'kersey', 'linsey-woolsey', 'vadmal', 'dowlas', 'jaconet', 'marcella', 'ninon', 'shweshwe', 'aso oke', 'kuba cloth', 'chilkat'],
      one_in_a_krillion: ['bombazine', 'byssus', 'sea silk', 'xiangyunsha', 'bashofu', 'kesi', 'samite', 'sarcenet', 'baudekin', 'grogram', 'paduasoy', 'camlet', 'calamanco', 'linsey-woolsey', 'vadmal', 'osnaburg', 'huckaback', 'dowlas', 'aleppine', 'paramatta'],
    },
  },
  {
    id: 'art-movement',
    text: 'Name an art movement or style',
    category: 'culture_everyday',
    hint: 'Painting, architecture, sculpture, or design',
    samplePlankton: 'Impressionism',
    sampleKrillion: 'Rayonism',
    knownAnswers: {
      plankton: ['impressionism', 'surrealism', 'cubism', 'renaissance', 'baroque', 'pop art', 'abstract', 'abstract expressionism', 'realism', 'gothic', 'art deco', 'art nouveau', 'minimalism', 'romanticism', 'modernism', 'postmodernism'],
      too_clever: ['expressionism', 'dada', 'dadaism', 'fauvism', 'futurism', 'rococo', 'neoclassicism', 'bauhaus', 'pointillism', 'brutalism', 'post-impressionism', 'symbolism', 'mannerism', 'constructivism', 'ukiyo-e', 'photorealism', 'conceptual art', 'op art', 'kinetic art'],
      schooler: ['de stijl', 'neoplasticism', 'suprematism', 'vorticism', 'precisionism', 'social realism', 'magic realism', 'new objectivity', 'neue sachlichkeit', 'die brucke', 'der blaue reiter', 'vienna secession', 'jugendstil', 'arts and crafts', 'pre-raphaelite', 'hudson river school', 'barbizon school', 'luminism', 'tonalism', 'divisionism', 'les nabis', 'ashcan school', 'harlem renaissance', 'art brut', 'outsider art', 'color field', 'arte povera', 'fluxus', 'land art', 'neo-expressionism', 'superflat', 'memphis', 'international style', 'googie', 'deconstructivism', 'metabolism', 'romanesque', 'byzantine'],
      rare: ['orphism', 'rayonism', 'synchromism', 'purism', 'concrete art', 'neo-concretism', 'tropicalia', 'group zero', 'spatialism', 'lettrism', 'situationism', 'nouveau realisme', 'capitalist realism', 'viennese actionism', 'pittura metafisica', 'macchiaioli', 'aeropainting', 'cobra', 'tachisme', 'art informel', 'gutai', 'mono-ha', 'dansaekhwa', 'peredvizhniki', 'mir iskusstva', 'sots art', 'rinpa', 'shin-hanga', 'heidelberg school', 'les automatistes', 'chicago imagists', 'light and space', 'stuckism', 'biedermeier', 'churrigueresque', 'plateresque', 'manueline', 'mudejar'],
      deep_cut: ['tubism', 'cubo-futurism', 'madi', 'supports/surfaces', 'arte nucleare', 'scapigliatura', 'knave of diamonds', 'kyushu-ha', 'hi-red center', 'plasticiens', 'hairy who', 'finish fetish', 'pattern and decoration', 'remodernism', 'bamboccianti', 'utrecht caravaggism', 'troubadour style', 'nazarene', 'cloisonnism', 'synthetism', 'skagen painters', 'amsterdam school', 'carolingian', 'ottonian'],
      one_in_a_krillion: ['rayonism', 'synchromism', 'tubism', 'aeropittura', 'bamboccianti', 'scapigliatura', 'supports/surfaces', 'madi', 'kyushu-ha', 'hi-red center', 'dansaekhwa', 'plasticiens', 'les automatistes', 'knave of diamonds', 'sots art', 'aptart', 'fynboerne'],
    },
  },
  {
    id: 'card-game',
    text: 'Name a playing card game',
    category: 'culture_everyday',
    hint: 'Played with a standard deck or dedicated cards',
    samplePlankton: 'Poker',
    sampleKrillion: 'Königrufen',
    knownAnswers: {
      plankton: ['poker', 'blackjack', 'uno', 'solitaire', 'go fish', 'war', 'hearts', 'spades', 'rummy', 'gin rummy', 'crazy eights', 'old maid', 'bridge', 'texas holdem', '21'],
      too_clever: ['euchre', 'pinochle', 'canasta', 'cribbage', 'baccarat', 'klondike', 'spider solitaire', 'freecell', 'slapjack', 'egyptian ratscrew', 'spoons', 'speed', 'president', 'phase 10', 'skip-bo', 'exploding kittens', 'cards against humanity', 'magic the gathering', 'whist', 'tarot', 'oh hell', 'kemps', 'dutch blitz'],
      schooler: ['skat', 'schafkopf', 'doppelkopf', 'jass', 'belote', 'piquet', 'bezique', 'schnapsen', 'briscola', 'scopa', 'tressette', 'mus', 'truco', 'sueca', 'buraco', 'cabo', 'yaniv', 'tonk', 'bid whist', '500', 'tien len', 'big two', 'dou dizhu', 'sheng ji', 'daifugo', 'koi-koi', 'hanafuda', 'durak', 'preferans', 'klaverjas', 'cassino', 'sheepshead', 'rook', 'faro', 'teen patti', 'andar bahar', 'hokm', 'tarneeb', 'baloot', 'barbu', 'wizard', 'skull king', 'the crew', 'scout', 'tichu', 'hanabi', 'dominion', 'gwent', 'balatro'],
      rare: ['konigrufen', 'tarock', 'zole', 'ulti', 'ecarte', 'manille', 'scopone', 'tute', 'rikken', 'toepen', 'sedma', 'spoil five', 'napoleon', 'ombre', 'quadrille', 'three card brag', 'conquian', 'khanhoo', 'oicho-kabu', 'karuta', 'haggis', 'bottle imp', 'fox in the forest', 'cat in the box', 'pisti', 'batak', 'basra', 'all fours', 'pitch', 'cinch', 'lanterloo', 'gops', 'eleusis', 'mao', '6 nimmt', 'regicide'],
      deep_cut: ['tapp tarock', 'zwanzigerrufen', 'troccas', 'minchiate', 'tarocchini', 'skruuvi', 'vint', 'marias', 'prsi', 'watten', 'grasobern', 'bauernschnapsen', 'schieber', 'rubicon bezique', 'gleek', 'noddy', 'bassette', 'lansquenet', 'trente et quarante', 'hachi-hachi', 'go-stop', 'seotda', 'cucu', 'kille', 'vogelspiel', 'scoundrel', 'gridcannon'],
      one_in_a_krillion: ['konigrufen', 'zwanzigerrufen', 'troccas', 'minchiate', 'skruuvi', 'vint', 'grasobern', 'bauernschnapsen', 'gleek', 'noddy', 'bassette', 'lansquenet', 'hachi-hachi', 'kille', 'vogelspiel', 'hexenspiel'],
    },
  },
  {
    id: 'knot-type',
    text: 'Name a type of knot',
    category: 'culture_everyday',
    hint: 'Sailing, climbing, scouting, necktie, or decorative',
    samplePlankton: 'Square knot',
    sampleKrillion: 'Zeppelin bend',
    knownAnswers: {
      plankton: ['square knot', 'bowline', 'slip knot', 'slipknot', 'windsor', 'half windsor', 'full windsor', 'double knot', 'granny knot', 'noose', 'figure eight', 'figure-eight', 'reef knot', 'overhand', 'overhand knot'],
      too_clever: ['clove hitch', 'half hitch', 'two half hitches', 'taut-line hitch', 'sheepshank', 'sheet bend', 'timber hitch', 'fishermans knot', 'four-in-hand', 'pratt knot', 'eldredge', 'trinity knot', 'monkeys fist', 'turks head', 'surgeons knot', 'truckers hitch', 'prusik', 'alpine butterfly', 'gordian knot', 'celtic knot'],
      schooler: ['double fisherman', 'blood knot', 'palomar knot', 'improved clinch', 'uni knot', 'albright knot', 'fg knot', 'buntline hitch', 'anchor hitch', 'carrick bend', 'water knot', 'munter hitch', 'cow hitch', 'larks head', 'girth hitch', 'constrictor knot', 'rolling hitch', 'midshipmans hitch', 'blakes hitch', 'klemheist', 'highwaymans hitch', 'siberian hitch', 'spanish bowline', 'yosemite bowline', 'honda knot', 'poachers knot', 'barrel hitch', 'stevedore knot', 'diamond knot', 'star knot', 'matthew walker', 'true lovers knot'],
      rare: ['zeppelin bend', 'ashley bend', 'hunters bend', 'icicle hitch', 'farrimond friction hitch', 'strangle knot', 'boa knot', 'kalmyk loop', 'eskimo bowline', 'ashley stopper', 'oystermans stopper', 'wall and crown', 'heaving line knot', 'jury mast knot', 'jug sling', 'cats paw', 'blackwall hitch', 'marlinespike hitch', 'bimini twist', 'san diego jam', 'trilene knot', 'thief knot', 'grief knot', 'josephine knot', 'pan chang', 'van wijk', 'merovingian', 'balthus'],
      deep_cut: ['rosendahl bend', 'reaver bend', 'fiador knot', 'valdotain tresse', 'distel hitch', 'schwabisch', 'knut hitch', 'michoacan', 'radium release hitch', 'garda hitch', 'ground-line hitch', 'lobster buoy hitch', 'aberdeen knot', 'millers knot', 'west country whipping', 'turle knot', 'pitzen knot', 'slim beauty', 'pineapple knot', 'gaucho knot', 'manrope knot', 'shroud knot'],
      one_in_a_krillion: ['zeppelin bend', 'rosendahl bend', 'reaver bend', 'fiador knot', 'farrimond friction hitch', 'valdotain tresse', 'radium release hitch', 'garda hitch', 'lobster buoy hitch', 'aberdeen knot', 'turle knot', 'jansik special', 'prolong knot', 'oystermans stopper'],
    },
  },
  {
    id: 'hat-headwear',
    text: 'Name a type of hat or headwear',
    category: 'culture_everyday',
    hint: 'Everyday, ceremonial, historical, or cultural',
    samplePlankton: 'Baseball cap',
    sampleKrillion: 'Bycocket',
    knownAnswers: {
      plankton: ['baseball cap', 'cap', 'beanie', 'fedora', 'top hat', 'cowboy hat', 'beret', 'sombrero', 'sun hat', 'bucket hat', 'crown', 'helmet', 'visor', 'trucker hat', 'bowler', 'bowler hat', 'chef hat'],
      too_clever: ['trilby', 'panama hat', 'fez', 'turban', 'boater', 'derby', 'stetson', 'ushanka', 'flat cap', 'newsboy cap', 'tam o shanter', 'pork pie', 'porkpie', 'deerstalker', 'pith helmet', 'tricorne', 'bicorne', 'bonnet', 'tiara', 'balaclava', 'kippah', 'yarmulke', 'mitre', 'mortarboard', 'cloche', 'fascinator', 'pillbox hat'],
      schooler: ['homburg', 'akubra', 'slouch hat', 'campaign hat', 'kepi', 'shako', 'bearskin', 'busby', 'pickelhaube', 'glengarry', 'balmoral', 'kufi', 'taqiyah', 'songkok', 'pakol', 'papakha', 'kalpak', 'chullo', 'barretina', 'tyrolean', 'biretta', 'zucchetto', 'shtreimel', 'dastar', 'non la', 'kasa', 'kabuto', 'gat', 'salakot', 'blangkon', 'keffiyeh', 'shemagh', 'gele', 'coif', 'wimple', 'hennin', 'capotain', 'toque', 'tuque', 'phrygian cap', 'souwester', 'garrison cap'],
      rare: ['bycocket', 'chaperon', 'liripipe', 'gibus', 'calash', 'galero', 'saturno', 'kamilavka', 'klobuk', 'spodik', 'dhaka topi', 'tanjak', 'tarboosh', 'chechia', 'tagelmust', 'mokorotlo', 'eboshi', 'jingasa', 'monmouth cap', 'poke bonnet', 'morion', 'sallet', 'bascinet', 'barbute', 'spangenhelm', 'petasos', 'pileus', 'nemes', 'pschent', 'kokoshnik', 'czapka'],
      deep_cut: ['escoffion', 'montero', 'thrum cap', 'chapeau bras', 'wideawake', 'billycock', 'fontange', 'bergere', 'dolly varden', 'camauro', 'triregnum', 'skufia', 'rogatywka', 'budenovka', 'bashlyk', 'txapela', 'montera', 'sombrero vueltiao', 'jeongjagwan', 'kanmuri', 'tengai', 'wushamao', 'mianguan', 'kausia', 'khepresh', 'atef', 'caubeen'],
      one_in_a_krillion: ['bycocket', 'escoffion', 'thrum cap', 'chapeau bras', 'fontange', 'camauro', 'triregnum', 'kamilavka', 'rogatywka', 'sombrero vueltiao', 'jeongjagwan', 'tengai', 'mianguan', 'kausia', 'khepresh', 'abeti-aja'],
    },
  },
  {
    id: 'bread-type',
    text: 'Name a type of bread',
    category: 'culture_everyday',
    hint: 'Loaf, flatbread, roll, or regional specialty',
    samplePlankton: 'Sourdough',
    sampleKrillion: 'Waterford blaa',
    knownAnswers: {
      plankton: ['sourdough', 'white bread', 'wheat', 'whole wheat', 'baguette', 'rye', 'brioche', 'ciabatta', 'focaccia', 'naan', 'pita', 'bagel', 'croissant', 'cornbread', 'banana bread', 'garlic bread', 'french bread', 'pumpernickel', 'tortilla'],
      too_clever: ['challah', 'pretzel', 'english muffin', 'biscuit', 'scone', 'flatbread', 'lavash', 'roti', 'chapati', 'paratha', 'matzo', 'panettone', 'stollen', 'babka', 'soda bread', 'milk bread', 'shokupan', 'kaiser roll', 'cuban bread', 'bolillo', 'arepa', 'pupusa', 'crumpet', 'frybread', 'bannock'],
      schooler: ['injera', 'khachapuri', 'puri', 'bhatura', 'kulcha', 'dosa', 'appam', 'barbari', 'sangak', 'manakish', 'pide', 'simit', 'tsoureki', 'borodinsky', 'blini', 'bublik', 'obwarzanek', 'kolache', 'langos', 'kugelhopf', 'zopf', 'vollkornbrot', 'knackebrod', 'limpa', 'rugbrod', 'lefse', 'fougasse', 'miche', 'boule', 'batard', 'kouign-amann', 'grissini', 'taralli', 'pane carasau', 'piadina', 'broa', 'pao de queijo', 'marraqueta', 'concha', 'pandebono', 'damper', 'pandesal', 'mantou', 'youtiao', 'melonpan', 'roti canai', 'msemen', 'baghrir', 'mandazi', 'vetkoek', 'bara brith', 'barmbrack'],
      rare: ['shotis puri', 'sheermal', 'taftan', 'taboon', 'markook', 'bazlama', 'lagana', 'somun', 'lepinja', 'cozonac', 'banitsa', 'pampushka', 'kalach', 'houska', 'vanocka', 'tunnbrod', 'rieska', 'karjalanpiirakka', 'laufabraud', 'rugbraud', 'suikerbrood', 'cramique', 'pan de cristal', 'bolo do caco', 'coppia ferrarese', 'schiacciata', 'tigella', 'friselle', 'casatiello', 'hallulla', 'almojabana', 'birote', 'cemita', 'bammy', 'casabe', 'rewena', 'obi non', 'baursak', 'lahoh', 'malawach', 'jachnun', 'kubaneh', 'harcha', 'aish baladi', 'himbasha', 'potbrood', 'agege bread', 'stottie', 'rowie', 'sally lunn', 'anadama', 'salt-rising bread', 'waterford blaa'],
      deep_cut: ['manchet', 'maslin', 'rewena paraoa', 'aberdeen rowie', 'vortbrod', 'pane guttiau', 'ciriola', 'regueifa', 'mollete', 'tonis puri', 'shelpek', 'katlama', 'bhakri', 'thepla', 'shaobing', 'kisra', 'canjeero', 'kesra', 'matlouh', 'aish merahrah', 'shamsi', 'mosbolletjies', 'roosterkoek', 'tapalapa', 'churrasca', 'daktyla'],
      one_in_a_krillion: ['waterford blaa', 'salt-rising bread', 'aberdeen rowie', 'manchet', 'maslin', 'rewena paraoa', 'laufabraud', 'coppia ferrarese', 'pane guttiau', 'tonis puri', 'kisra', 'canjeero', 'aish merahrah', 'mosbolletjies', 'tapalapa', 'anadama'],
    },
  },
  // ==================== EXPANDED DAILY DIVE POOL (+20) ====================
  {
    id: 'phobia-name',
    text: 'Name a recognized phobia',
    category: 'science_tech',
    hint: 'Specific fear with a named term',
    samplePlankton: 'Arachnophobia',
    sampleKrillion: 'Xanthophobia',
    knownAnswers: {
      plankton: ['arachnophobia', 'claustrophobia', 'acrophobia', 'agoraphobia', 'trypophobia', 'coulrophobia', 'hydrophobia', 'aerophobia', 'ophidiophobia'],
      too_clever: ['thalassophobia', 'nyctophobia', 'trypanophobia', 'hemophobia', 'emetophobia', 'germaphobia', 'mysophobia', 'glossophobia', 'megalophobia', 'astraphobia'],
      schooler: ['xenophobia', 'cynophobia', 'entomophobia', 'entemophobia', 'pyrophobia', 'thanatophobia', 'necrophobia', 'chronophobia', 'nomophobia', 'phonophobia', 'photophobia', 'dentophobia', 'nosocomephobia', 'atychiphobia', 'autophobia'],
      rare: ['anatidaephobia', 'hippopotomonstrosesquippedaliophobia', 'sesquipedalophobia', 'triskaidekaphobia', 'paraskevidekatriaphobia', 'pogonophobia', 'ablutophobia', 'chiroptophobia', 'ornithophobia', 'ichthyophobia', 'ailurophobia', 'musophobia'],
      deep_cut: ['xanthophobia', 'koumpounophobia', 'turophobia', 'omphalophobia', 'papaphobia', 'eisoptrophobia', 'spectrophobia', 'cibophobia', 'siderodromophobia', 'hodophobia', 'ergophobia', 'ephebiphobia'],
      one_in_a_krillion: ['arachibutyrophobia', 'caligynephobia', 'deipnophobia', 'geliophobia', 'heliophobia', 'linonophobia', 'octophobia', 'papyrophobia', 'pluviophobia', 'vestiphobia', 'zemmiphobia'],
    },
  },
  {
    id: 'human-bone',
    text: 'Name a bone in the human body',
    category: 'science_tech',
    hint: 'Any anatomical bone from skull to toe',
    samplePlankton: 'Femur',
    sampleKrillion: 'Pisiform',
    knownAnswers: {
      plankton: ['femur', 'skull', 'rib', 'ribs', 'spine', 'pelvis', 'collarbone', 'clavicle', 'jaw', 'jawbone', 'mandible', 'kneecap', 'patella', 'humerus', 'tibia', 'fibula', 'radius', 'ulna', 'sternum'],
      too_clever: ['scapula', 'coccyx', 'tailbone', 'sacrum', 'stapes', 'stirrup', 'hyoid', 'cranium', 'vertebra', 'phalanges', 'metacarpal', 'metatarsal', 'carpals', 'tarsals', 'maxilla', 'zygomatic'],
      schooler: ['malleus', 'incus', 'ilium', 'ischium', 'pubis', 'calcaneus', 'talus', 'scaphoid', 'sphenoid', 'ethmoid', 'vomer', 'palatine', 'lacrimal', 'occipital', 'parietal', 'temporal', 'frontal', 'manubrium'],
      rare: ['pisiform', 'triquetrum', 'lunate', 'hamate', 'capitate', 'trapezium', 'trapezoid', 'cuboid', 'navicular', 'cuneiform', 'xiphoid', 'atlas', 'axis'],
      deep_cut: ['sesamoid', 'fabella', 'cyamella', 'inferior nasal concha', 'os trigonum', 'wormian bone', 'medial cuneiform', 'lateral cuneiform', 'intermediate cuneiform'],
      one_in_a_krillion: ['pisiform', 'fabella', 'cyamella', 'os trigonum', 'inferior nasal concha', 'hamate', 'triquetrum', 'sutural bone'],
    },
  },
  {
    id: 'space-mission',
    text: 'Name a space mission or spacecraft',
    category: 'science_tech',
    hint: 'Crewed flight, probe, rover, or telescope',
    samplePlankton: 'Apollo 11',
    sampleKrillion: 'Giotto',
    knownAnswers: {
      plankton: ['apollo 11', 'voyager 1', 'voyager 2', 'voyager', 'sputnik', 'sputnik 1', 'iss', 'hubble', 'james webb', 'jwst', 'challenger', 'columbia', 'discovery', 'atlantis', 'endeavour', 'curiosity', 'perseverance', 'starship', 'falcon 9'],
      too_clever: ['apollo 13', 'cassini', 'new horizons', 'artemis', 'artemis 1', 'juno', 'pioneer 10', 'pioneer 11', 'vostok 1', 'soyuz', 'dragon', 'opportunity', 'spirit', 'ingenuity', 'parker solar probe', 'rosetta'],
      schooler: ['galileo', 'magellan', 'viking 1', 'viking 2', 'mariner 4', 'mariner 9', 'mariner 10', 'kepler', 'chandra', 'spitzer', 'tess', 'gaia', 'osiris-rex', 'dart', 'lucy', 'psyche', 'europa clipper', 'chandrayaan-3', 'chang e 4', 'tiangong', 'mir', 'skylab', 'gemini 4', 'mercury'],
      rare: ['hayabusa', 'hayabusa2', 'dawn', 'messenger', 'bepicolombo', 'akatsuki', 'venera 7', 'venera 13', 'luna 9', 'lunokhod', 'philae', 'huygens', 'ulysses', 'stardust', 'deep impact', 'near shoemaker', 'genesis', 'soho', 'juic', 'juice'],
      deep_cut: ['giotto', 'vega 1', 'vega 2', 'sakigake', 'suisei', 'clementine', 'smart-1', 'kaguya', 'selene', 'ikaros', 'slims', 'slim', 'danuri', 'beresheet', 'mangalyaan', 'tianwen-1', 'cheops', 'euclid', 'xrism'],
      one_in_a_krillion: ['giotto', 'sakigake', 'suisei', 'ikaros', 'venera 13', 'smart-1', 'clementine', 'near shoemaker', 'vega 2', 'granat', 'hipparcos', 'coBE'],
    },
  },
  {
    id: 'weather-phenomenon',
    text: 'Name a weather phenomenon',
    category: 'science_tech',
    hint: 'Storm, optical effect, wind, or atmospheric event',
    samplePlankton: 'Tornado',
    sampleKrillion: 'Virga',
    knownAnswers: {
      plankton: ['tornado', 'hurricane', 'rain', 'snow', 'lightning', 'thunder', 'thunderstorm', 'blizzard', 'hail', 'fog', 'rainbow', 'wind', 'cyclone', 'typhoon', 'drought', 'flood', 'monsoon', 'sleet'],
      too_clever: ['tsunami', 'aurora', 'aurora borealis', 'northern lights', 'el nino', 'la nina', 'waterspout', 'dust devil', 'haboob', 'microburst', 'derecho', 'heat dome', 'polar vortex', 'acid rain', 'freezing rain', 'mist', 'frost', 'dew'],
      schooler: ['sun dog', 'sundog', 'parhelion', 'ball lightning', 'st elmos fire', 'saint elmos fire', 'fire whirl', 'firenado', 'thundersnow', 'ice storm', 'squall', 'gale', 'chinook', 'santa ana winds', 'mistral', 'sirocco', 'foehn', 'katabatic wind', 'trade wind', 'jet stream', 'atmospheric river'],
      rare: ['virga', 'graupel', 'hoarfrost', 'rime', 'diamond dust', 'ice fog', 'light pillar', 'moonbow', 'fogbow', 'brocken spectre', 'glory', 'green flash', 'red sprite', 'blue jet', 'elves', 'catatumbo lightning', 'morning glory cloud'],
      deep_cut: ['petrichor', 'circumzenithal arc', 'circumhorizontal arc', 'fire rainbow', 'belt of venus', 'alpenglow', 'fata morgana', 'steam devil', 'snownado', 'snow roller', 'ice needles', 'seiche', 'meteotsunami', 'pogonip', 'zonda', 'harmattan', 'bora'],
      one_in_a_krillion: ['virga', 'brocken spectre', 'circumzenithal arc', 'pogonip', 'catatumbo lightning', 'meteotsunami', 'red sprite', 'snow roller', 'graupel', 'harmattan'],
    },
  },
  {
    id: 'bridge-type-famous',
    text: 'Name a famous bridge or type of bridge',
    category: 'science_tech',
    hint: 'Structural style or named real-world bridge',
    samplePlankton: 'Golden Gate Bridge',
    sampleKrillion: 'Pont du Gard',
    knownAnswers: {
      plankton: ['golden gate', 'golden gate bridge', 'brooklyn bridge', 'london bridge', 'tower bridge', 'suspension bridge', 'drawbridge', 'arch bridge', 'sydney harbour bridge', 'rope bridge'],
      too_clever: ['cable-stayed bridge', 'cable stayed', 'truss bridge', 'beam bridge', 'cantilever bridge', 'viaduct', 'aqueduct', 'bascule bridge', 'covered bridge', 'george washington bridge', 'verrazzano', 'mackinac bridge', 'millau viaduct', 'rialto bridge', 'ponte vecchio'],
      schooler: ['akashi kaikyo', 'forth bridge', 'clifton suspension bridge', 'charles bridge', 'chain bridge', 'bosphorus bridge', 'oresund bridge', 'confederation bridge', 'chesapeake bay bridge', 'tacoma narrows', 'pont neuf', 'pont alexandre iii', 'bridge of sighs', 'stari most', 'kapellbrucke', 'box girder', 'trestle bridge', 'pontoon bridge', 'bailey bridge', 'swing bridge', 'vertical lift bridge'],
      rare: ['pont du gard', 'alcantara bridge', 'khaju bridge', 'si-o-se-pol', 'kintai bridge', 'chengyang bridge', 'zhaozhou bridge', 'anji bridge', 'iron bridge', 'garabit viaduct', 'landwasser viaduct', 'glenfinnan viaduct', 'bixby creek bridge', 'new river gorge bridge', 'royal gorge bridge', 'transporter bridge', 'lenticular truss', 'tied-arch bridge'],
      deep_cut: ['puente nuevo', 'rakotzbrucke', 'devils bridge', 'falkirk wheel', 'magdeburg water bridge', 'pontcysyllte aqueduct', 'danyang-kunshan', 'duge bridge', 'huajiang', 'rolling bridge', 'curling bridge', 'clapper bridge', 'moon bridge', 'living root bridge'],
      one_in_a_krillion: ['pont du gard', 'zhaozhou bridge', 'kintai bridge', 'pontcysyllte aqueduct', 'magdeburg water bridge', 'khaju bridge', 'transporter bridge', 'clapper bridge', 'lenticular truss', 'alcantara bridge'],
    },
  },
  {
    id: 'desert-world',
    text: 'Name a desert on Earth',
    category: 'world_history',
    hint: 'Hot, cold, polar, or coastal desert',
    samplePlankton: 'Sahara',
    sampleKrillion: 'Danakil',
    knownAnswers: {
      plankton: ['sahara', 'gobi', 'mojave', 'arabian', 'antarctica', 'antarctic', 'kalahari', 'sonoran', 'death valley'],
      too_clever: ['atacama', 'arctic', 'namib', 'chihuahuan', 'great basin', 'patagonian', 'thar', 'outback', 'great victoria', 'simpson', 'syrian', 'negev', 'sinai'],
      schooler: ['taklamakan', 'karakum', 'kyzylkum', 'rub al khali', 'empty quarter', 'gibson', 'tanami', 'great sandy', 'painted desert', 'black rock', 'red desert', 'sechura', 'monte', 'karoo', 'lut', 'dasht-e lut', 'dasht-e kavir', 'nubian', 'libyan'],
      rare: ['danakil', 'chalbi', 'nyiri', 'ogaden', 'registan', 'cholistan', 'kharan', 'thal', 'ordos', 'badain jaran', 'tengger', 'gurbantunggut', 'lop', 'ust-yurt', 'rynp', 'ryn', 'tabernas', 'bardenas reales', 'accona', 'deliblato'],
      deep_cut: ['bledow', 'carcross', 'tatacoa', 'la guajira', 'lençóis maranhenses', 'lencois maranhenses', 'kaokoveld', 'richtersveld', 'strzelecki', 'sturt stony', 'tirari', 'pedirka', 'rangipo', 'mocamedes', 'tanezrouft', 'tenere'],
      one_in_a_krillion: ['danakil', 'bledow', 'carcross', 'tabernas', 'badain jaran', 'rangipo', 'tanezrouft', 'chalbi', 'dasht-e lut', 'deliblato', 'accona'],
    },
  },
  {
    id: 'mountain-range',
    text: 'Name a mountain range',
    category: 'world_history',
    hint: 'Any major or regional range on Earth',
    samplePlankton: 'Himalayas',
    sampleKrillion: 'Drakensberg',
    knownAnswers: {
      plankton: ['himalayas', 'rockies', 'rocky mountains', 'andes', 'alps', 'appalachians', 'appalachian mountains'],
      too_clever: ['ural', 'urals', 'ural mountains', 'pyrenees', 'sierra nevada', 'cascades', 'cascade range', 'atlas', 'atlas mountains', 'caucasus', 'carpathians', 'karakoram', 'blue ridge', 'smoky mountains', 'great smoky mountains', 'ozarks', 'dolomites', 'apennines'],
      schooler: ['hindu kush', 'pamirs', 'tian shan', 'kunlun', 'altai', 'zagros', 'taurus', 'alborz', 'elburz', 'drakensberg', 'southern alps', 'great dividing range', 'sierra madre', 'adirondacks', 'catskills', 'white mountains', 'green mountains', 'tetons', 'wasatch', 'alaska range', 'brooks range', 'coast mountains', 'laurentians', 'scandinavian mountains', 'pennines', 'grampians', 'balkans', 'dinaric alps', 'pindus', 'rhodope', 'tatras'],
      rare: ['transantarctic', 'ellsworth', 'rwenzori', 'virunga', 'ethiopian highlands', 'tibesti', 'ahaggar', 'hoggar', 'western ghats', 'eastern ghats', 'vindhya', 'satpura', 'aravalli', 'hengduan', 'qinling', 'japanese alps', 'barisan', 'jayawijaya', 'owen stanley', 'cordillera blanca', 'serra do mar', 'guiana highlands', 'mackenzie mountains', 'chugach', 'wrangell'],
      deep_cut: ['verkhoyansk', 'chersky', 'stanovoy', 'sikhote-alin', 'sayan', 'khibiny', 'cantabrian', 'vosges', 'jura', 'harz', 'sudetes', 'ore mountains', 'erzgebirge', 'pontic', 'anti-lebanon', 'hejaz', 'hajar', 'sulaiman', 'kirthar', 'annamite', 'cardamom', 'cairngorms', 'macgillycuddys reeks'],
      one_in_a_krillion: ['drakensberg', 'verkhoyansk', 'khibiny', 'rwenzori', 'tibesti', 'hengduan', 'sikhote-alin', 'macgillycuddys reeks', 'annamite', 'aravalli', 'stanovoy'],
    },
  },
  {
    id: 'ancient-site',
    text: 'Name an ancient city or archaeological site',
    category: 'world_history',
    hint: 'Ruins, lost city, or prehistoric site',
    samplePlankton: 'Pompeii',
    sampleKrillion: 'Gobekli Tepe',
    knownAnswers: {
      plankton: ['pompeii', 'machu picchu', 'rome', 'athens', 'troy', 'babylon', 'atlantis', 'stonehenge', 'giza', 'petra', 'chichen itza', 'angkor wat', 'sparta', 'alexandria', 'jerusalem', 'carthage'],
      too_clever: ['teotihuacan', 'tenochtitlan', 'tikal', 'herculaneum', 'knossos', 'ephesus', 'persepolis', 'ur', 'uruk', 'nineveh', 'luxor', 'thebes', 'memphis', 'carnac', 'easter island', 'rapa nui', 'mesa verde', 'cahokia'],
      schooler: ['gobekli tepe', 'catalhoyuk', 'mohenjo-daro', 'harappa', 'palenque', 'copan', 'uxmal', 'calakmul', 'cuzco', 'ollantaytambo', 'tiwanaku', 'chan chan', 'caral', 'great zimbabwe', 'timbuktu', 'meroe', 'axum', 'leptis magna', 'volubilis', 'palmyra', 'baalbek', 'jerash', 'hattusa', 'mycenae', 'delphi', 'olympia', 'delos', 'paestum', 'ostia antica', 'newgrange', 'skara brae', 'avebury', 'sutton hoo', 'terracotta army', 'xian', 'bagan', 'borobudur', 'prambanan', 'sigiriya', 'anuradhapura', 'hampi'],
      rare: ['karahan tepe', 'derinkuyu', 'nemrut', 'ani', 'susa', 'pasargadae', 'ctesiphon', 'mari', 'ebla', 'ugarit', 'hatra', 'dura-europos', 'apamea', 'byblos', 'tyre', 'sidon', 'megiddo', 'masada', 'qumran', 'amarna', 'abydos', 'saqqara', 'karnak', 'abu simbel', 'kerma', 'djenne-djenno', 'kilwa kisiwani', 'nan madol', 'chaco canyon', 'poverty point', 'monte alban', 'mitla', 'el tajin', 'el mirador', 'chavin de huantar', 'sacsayhuaman', 'kuelap', 'nazca'],
      deep_cut: ['akrotiri', 'vergina', 'butrint', 'apolonia', 'pliska', 'sarmizegetusa', 'viminacium', 'aquileia', 'empuries', 'italica', 'conimbriga', 'biskupin', 'hedeby', 'birka', 'arkaim', 'merv', 'nisa', 'samarkand', 'afrasiyab', 'taxila', 'dholavira', 'lothal', 'nalanda', 'sanchi', 'ajanta', 'ellora', 'sanxingdui', 'yinxu', 'liangzhu', 'sukhothai', 'ayutthaya', 'my son', 'plain of jars'],
      one_in_a_krillion: ['gobekli tepe', 'nan madol', 'sanxingdui', 'dholavira', 'karahan tepe', 'sarmizegetusa', 'akrotiri', 'arkaim', 'djenne-djenno', 'chavin de huantar', 'biskupin', 'ctesiphon'],
    },
  },
  {
    id: 'sea-gulf-strait',
    text: 'Name a sea, gulf, or ocean strait',
    category: 'world_history',
    hint: 'Named body of saltwater or narrow passage',
    samplePlankton: 'Mediterranean Sea',
    sampleKrillion: 'Weddell Sea',
    knownAnswers: {
      plankton: ['mediterranean', 'mediterranean sea', 'red sea', 'black sea', 'dead sea', 'caribbean', 'caribbean sea', 'gulf of mexico', 'persian gulf', 'english channel', 'bering strait', 'strait of gibraltar', 'north sea', 'baltic sea', 'south china sea'],
      too_clever: ['caspian sea', 'aral sea', 'aegean sea', 'adriatic sea', 'arabian sea', 'coral sea', 'tasman sea', 'sargasso sea', 'sea of japan', 'east china sea', 'yellow sea', 'strait of hormuz', 'strait of malacca', 'strait of magellan', 'bosphorus', 'dardanelles', 'gulf of california', 'gulf of alaska', 'hudson bay'],
      schooler: ['ionian sea', 'tyrrhenian sea', 'ligurian sea', 'alboran sea', 'levantine sea', 'sea of marmara', 'sea of azov', 'irish sea', 'celtic sea', 'norwegian sea', 'barents sea', 'kara sea', 'laptev sea', 'white sea', 'beaufort sea', 'chukchi sea', 'bering sea', 'sea of okhotsk', 'philippine sea', 'andaman sea', 'java sea', 'celebes sea', 'sulu sea', 'banda sea', 'timor sea', 'arafura sea', 'ross sea', 'weddell sea', 'drake passage', 'strait of dover', 'strait of messina', 'cook strait', 'bass strait', 'torres strait', 'bab-el-mandeb', 'gulf of aden', 'gulf of oman', 'gulf of guinea', 'gulf of thailand', 'gulf of tonkin', 'gulf of st lawrence', 'gulf of finland', 'gulf of bothnia'],
      rare: ['labrador sea', 'baffin bay', 'davis strait', 'denmark strait', 'scotia sea', 'amundsen sea', 'bellingshausen sea', 'davis sea', 'mawson sea', 'cosmonauts sea', 'flores sea', 'molucca sea', 'halmahera sea', 'ceram sea', 'savu sea', 'bismarck sea', 'solomon sea', 'koro sea', 'seto inland sea', 'bohai sea', 'sunda strait', 'lombok strait', 'makassar strait', 'taiwan strait', 'korea strait', 'tsushima strait', 'tsugaru strait', 'la perouse strait', 'tartary strait', 'kerch strait', 'strait of otranto', 'strait of sicily', 'strait of bonifacio', 'skagerrak', 'kattegat', 'oresund', 'palk strait', 'mozambique channel', 'yucatan channel', 'florida strait', 'windward passage', 'mona passage'],
      deep_cut: ['wadden sea', 'pechora sea', 'shantar sea', 'sibuyan sea', 'visayan sea', 'camotes sea', 'bohol sea', 'mindanao sea', 'natuna sea', 'bali sea', 'gulf of carpentaria', 'spencer gulf', 'gulf of aqaba', 'gulf of suez', 'gulf of sidra', 'gulf of gabes', 'gulf of lion', 'gulf of genoa', 'gulf of riga', 'gulf of taranto', 'gulf of corinth', 'saronic gulf', 'gulf of darien', 'gulf of fonseca', 'gulf of paria', 'gulf of guayaquil', 'juan de fuca', 'hecate strait', 'narres strait', 'nares strait', 'lancaster sound', 'mcclure strait'],
      one_in_a_krillion: ['weddell sea', 'cosmonauts sea', 'wadden sea', 'skagerrak', 'kattegat', 'bab-el-mandeb', 'savu sea', 'sibuyan sea', 'tsugaru strait', 'nares strait', 'pechora sea', 'halmahera sea'],
    },
  },
  {
    id: 'peninsula-world',
    text: 'Name a peninsula on Earth',
    category: 'world_history',
    hint: 'Landmass surrounded by water on three sides',
    samplePlankton: 'Florida',
    sampleKrillion: 'Kamchatka',
    knownAnswers: {
      plankton: ['florida', 'italy', 'italian peninsula', 'korean peninsula', 'korea', 'arabian peninsula', 'arabia', 'baja', 'baja california', 'iberian peninsula', 'iberia', 'india', 'indian peninsula', 'alaska', 'michigan'],
      too_clever: ['yucatan', 'scandinavian peninsula', 'scandinavia', 'balkan peninsula', 'balkans', 'sinai', 'sinai peninsula', 'crimea', 'crimean peninsula', 'cape cod', 'malay peninsula', 'indochina', 'anatolia', 'asia minor', 'horn of africa', 'somali peninsula', 'antarctic peninsula', 'peloponnese'],
      schooler: ['kamchatka', 'jutland', 'brittany', 'cornwall', 'normandy', 'cotentin', 'kola', 'kola peninsula', 'delmarva', 'olympic peninsula', 'kenai', 'seward', 'upper peninsula', 'nova scotia', 'gaspe', 'labrador', 'ungava', 'niagara', 'bruce peninsula', 'cape york', 'eyre peninsula', 'yorke peninsula', 'fleurieu', 'mornington', 'otago', 'banks peninsula', 'coromandel', 'northland', 'shandong', 'liaodong', 'leizhou', 'kowloon', 'kathiawar', 'gujarat', 'qatar', 'musandam', 'gallipoli', 'chalkidiki', 'attica', 'istria', 'salento', 'calabria', 'gargano'],
      rare: ['yamal', 'taymyr', 'gydan', 'chukchi', 'kanin', 'taman', 'kerch', 'mangyshlak', 'absheron', 'apscheron', 'karpas', 'akamas', 'mani', 'athos', 'peljesac', 'hel', 'sambia', 'courland', 'fosen', 'varanger', 'skagen', 'kintyre', 'gower', 'llyn', 'pembrokeshire', 'wirral', 'dingle', 'iveragh', 'beara', 'inishowen', 'nicoya', 'osa', 'azuero', 'paraguana', 'la guajira', 'valdes', 'taitao', 'brunswick', 'bataan', 'zamboanga', 'bicol', 'minahasa', 'bird head', 'doberai', 'huon', 'izu', 'boso', 'noto', 'shimokita', 'oshima', 'shiretoko'],
      deep_cut: ['snæfellsnes', 'snaefellsnes', 'reykjanes', 'westfjords', 'vatnsnes', 'trollaskagi', 'peniche', 'setubal', 'cap de creus', 'cap bon', 'ras ben sakka', 'bakassi', 'cap-vert', 'cape peninsula', 'masoaala', 'masoala', 'dampier', 'arnhem', 'gove', 'cobourg', 'freycinet', 'tasman peninsula', 'mahia', 'farewell spit', 'avalon', 'burin', 'bonavista', 'acadian', 'door peninsula', 'keweenaw', 'leelanau', 'thumb', 'palos verdes', 'monterey', 'marin', 'long beach'],
      one_in_a_krillion: ['kamchatka', 'yamal', 'taymyr', 'musandam', 'delmarva', 'keweenaw', 'karpas', 'absheron', 'shiretoko', 'snaefellsnes', 'bakassi', 'gower', 'peljesac'],
    },
  },
  {
    id: 'spice-herb',
    text: 'Name a culinary spice or herb',
    category: 'nature_ocean',
    hint: 'Dried spice, seed, root, bark, or fresh herb',
    samplePlankton: 'Cinnamon',
    sampleKrillion: 'Asafoetida',
    knownAnswers: {
      plankton: ['salt', 'pepper', 'black pepper', 'cinnamon', 'garlic', 'basil', 'oregano', 'parsley', 'thyme', 'rosemary', 'mint', 'paprika', 'cumin', 'ginger', 'nutmeg', 'vanilla', 'cilantro', 'coriander', 'chili', 'cayenne'],
      too_clever: ['saffron', 'turmeric', 'cardamom', 'clove', 'cloves', 'star anise', 'anise', 'fennel', 'dill', 'sage', 'chives', 'bay leaf', 'tarragon', 'allspice', 'mustard', 'curry', 'garam masala', 'wasabi', 'horseradish', 'lemongrass'],
      schooler: ['sumac', 'zaatar', 'fenugreek', 'caraway', 'marjoram', 'savory', 'chervil', 'borage', 'sorrel', 'lovage', 'hyssop', 'mace', 'juniper', 'sichuan pepper', 'pink peppercorn', 'white pepper', 'aleppo pepper', 'urfa biber', 'chipotle', 'ancho', 'achiote', 'annatto', 'galangal', 'kaffir lime', 'shiso', 'perilla', 'epazote', 'culantro', 'curry leaf', 'nigella', 'kalonji', 'poppy seed', 'sesame', 'celery seed', 'dill seed', 'lavender'],
      rare: ['asafoetida', 'hing', 'ajwain', 'amchur', 'amchoor', 'mahleb', 'mahlab', 'grains of paradise', 'melegueta', 'long pepper', 'cubeb', 'voatsiperifery', 'timut pepper', 'sansho', 'tonka bean', 'pandan', 'screwpine', 'black cardamom', 'kokum', 'tamarind', 'candlenut', 'kemiri', 'torch ginger', 'bunga kantan', 'vietnamese coriander', 'rau ram', 'hoja santa', 'mexican oregano', 'huacatay', 'black mint', 'wattleseed', 'lemon myrtle', 'tasmanian pepperberry', 'bush tomato'],
      deep_cut: ['epazote', 'korarima', 'uziza', 'ehuru', 'calabash nutmeg', 'selim pepper', 'grains of selim', 'uda', 'njansa', 'radhuni', 'kalpasi', 'stone flower', 'dagad phool', 'kapok buds', 'marathi moggu', 'ratan jot', 'alkanet', 'charoli', 'chironji', 'mastiha', 'mastic', 'angelica', 'sweet cicely', 'woodruff', 'costmary', 'salad burnet', 'mitsuba', 'kinome', 'myoga'],
      one_in_a_krillion: ['asafoetida', 'mahleb', 'grains of paradise', 'kalpasi', 'radhuni', 'voatsiperifery', 'huacatay', 'korarima', 'uziza', 'marathi moggu', 'sweet cicely', 'myoga'],
    },
  },
  {
    id: 'tree-fruit',
    text: 'Name a fruit that grows on a tree',
    category: 'nature_ocean',
    hint: 'Orchard, tropical, citrus, or wild tree fruit',
    samplePlankton: 'Apple',
    sampleKrillion: 'Jabuticaba',
    knownAnswers: {
      plankton: ['apple', 'orange', 'banana', 'peach', 'pear', 'cherry', 'lemon', 'lime', 'mango', 'coconut', 'plum', 'avocado', 'grapefruit', 'apricot', 'fig', 'pomegranate', 'papaya', 'olive'],
      too_clever: ['persimmon', 'guava', 'lychee', 'jackfruit', 'durian', 'starfruit', 'carambola', 'kumquat', 'tangerine', 'clementine', 'mandarin', 'nectarine', 'quince', 'date', 'breadfruit', 'mulberry', 'pawpaw', 'tamarind', 'pomelo', 'yuzu'],
      schooler: ['rambutan', 'mangosteen', 'longan', 'soursop', 'guanabana', 'cherimoya', 'custard apple', 'sugar apple', 'sweetsop', 'atemoya', 'sapodilla', 'mamey', 'sapote', 'loquat', 'medlar', 'jujube', 'ackee', 'feijoa', 'pineapple guava', 'bergamot', 'citron', 'buddhas hand', 'finger lime', 'calamansi', 'kaffir lime', 'ugli fruit', 'damson', 'mirabelle', 'greengage', 'crabapple', 'serviceberry', 'chokecherry', 'hackberry', 'carob'],
      rare: ['jabuticaba', 'jaboticaba', 'salak', 'snake fruit', 'langsat', 'duku', 'santol', 'cempedak', 'marang', 'cupuacu', 'bacuri', 'camu camu', 'acerola', 'surinam cherry', 'pitanga', 'grumichama', 'cashew apple', 'hog plum', 'ambarella', 'june plum', 'bilimbi', 'noni', 'canistel', 'eggfruit', 'lucuma', 'black sapote', 'white sapote', 'abiu', 'caimito', 'star apple', 'mamoncillo', 'genip', 'quenepa', 'baobab', 'marula', 'safou', 'dacryodes'],
      deep_cut: ['pulasan', 'kepel', 'matoa', 'gandaria', 'rambai', 'dabai', 'tarap', 'kwai muk', 'che', 'cudrania', 'osage orange', 'rowan', 'sorb apple', 'cornelian cherry', 'sea buckthorn', 'arbutus', 'strawberry tree', 'yangmei', 'bayberry', 'wax jambu', 'rose apple', 'malay apple', 'water apple', 'biriba', 'rollinia', 'pequi', 'buriti', 'chontaduro', 'peach palm', 'acai', 'cupuassu'],
      one_in_a_krillion: ['jabuticaba', 'kepel', 'pulasan', 'biriba', 'marang', 'cupuacu', 'bilimbi', 'canistel', 'medlar', 'safou', 'gandaria', 'kwai muk', 'matoa'],
    },
  },
  {
    id: 'insect-species',
    text: 'Name a type of insect',
    category: 'nature_ocean',
    hint: 'True six-legged insect (not spiders!)',
    samplePlankton: 'Ant',
    sampleKrillion: 'Dobsonfly',
    knownAnswers: {
      plankton: ['ant', 'bee', 'honeybee', 'bumblebee', 'wasp', 'hornet', 'fly', 'housefly', 'mosquito', 'butterfly', 'moth', 'beetle', 'ladybug', 'grasshopper', 'cricket', 'cockroach', 'dragonfly', 'praying mantis', 'mantis', 'termite', 'flea', 'firefly'],
      too_clever: ['cicada', 'locust', 'earwig', 'silverfish', 'stick bug', 'walking stick', 'leaf insect', 'dung beetle', 'stag beetle', 'rhinoceros beetle', 'hercules beetle', 'weevil', 'aphid', 'gnat', 'midge', 'horsefly', 'tsetse fly', 'fruit fly', 'damselfly', 'katydid', 'yellowjacket', 'bedbug', 'louse', 'lice', 'stink bug', 'june bug', 'mayfly'],
      schooler: ['lacewing', 'antlion', 'caddisfly', 'stonefly', 'dobsonfly', 'alderfly', 'snakefly', 'scorpionfly', 'hangingfly', 'owlfly', 'thrips', 'springtail', 'bristletail', 'firebrat', 'booklouse', 'barklouse', 'assassin bug', 'wheel bug', 'kissing bug', 'water strider', 'backswimmer', 'water boatman', 'giant water bug', 'cicada killer', 'tarantula hawk', 'mud dauber', 'ichneumon wasp', 'gall wasp', 'fig wasp', 'sawfly', 'horntail', 'botfly', 'robber fly', 'hoverfly', 'crane fly', 'blackfly', 'sandfly', 'click beetle', 'blister beetle', 'bombardier beetle', 'rove beetle', 'carrion beetle', 'burying beetle', 'tiger beetle', 'whirligig beetle', 'diving beetle', 'jewel beetle', 'longhorn beetle', 'bark beetle', 'atlas moth', 'luna moth', 'hawk moth', 'death head hawkmoth', 'monarch', 'swallowtail', 'morpho', 'mole cricket', 'jerusalem cricket', 'weta'],
      rare: ['mantidfly', 'mantisfly', 'twisted-wing parasite', 'strepsipteran', 'webspinner', 'embiid', 'zorapteran', 'angel insect', 'ice crawler', 'grylloblattid', 'heelwalker', 'gladiator bug', 'mantophasmatid', 'rock crawler', 'treehopper', 'planthopper', 'leafhopper', 'froghopper', 'spittlebug', 'lanternfly', 'spotted lanternfly', 'scale insect', 'cochineal', 'mealybug', 'whitefly', 'psyllid', 'lerp', 'velvet ant', 'cuckoo wasp', 'ensign wasp', 'fairyfly', 'chalcid', 'braconid', 'army ant', 'leafcutter ant', 'bullet ant', 'honeypot ant', 'dracula ant', 'trap-jaw ant'],
      deep_cut: ['dobsonfly', 'hellgrammite', 'fishfly', 'spongillafly', 'beaded lacewing', 'dustywing', 'snow scorpionfly', 'snow flea', 'boreid', 'bat fly', 'louse fly', 'ked', 'bee louse', 'stalk-eyed fly', 'phantom midge', 'non-biting midge', 'net-winged midge', 'blepharicerid', 'tangle-veined fly', 'mydas fly', 'bee fly', 'thick-headed fly', 'scuttle fly', 'humpbacked fly', 'picture-winged fly', 'marsh beetle', 'featherwing beetle', 'pleasing fungus beetle', 'ironclad beetle', 'diabolical ironclad beetle', 'trilobite beetle', 'giraffe weevil', 'acorn weevil', 'violin beetle', 'glowworm'],
      one_in_a_krillion: ['dobsonfly', 'webspinner', 'zorapteran', 'heelwalker', 'ice crawler', 'mantidfly', 'strepsipteran', 'trilobite beetle', 'diabolical ironclad beetle', 'fairyfly', 'spongillafly', 'violin beetle', 'giraffe weevil'],
    },
  },
  {
    id: 'reptile-amphibian',
    text: 'Name a reptile or amphibian',
    category: 'nature_ocean',
    hint: 'Lizard, snake, turtle, frog, salamander, or crocodilian',
    samplePlankton: 'Crocodile',
    sampleKrillion: 'Tuatara',
    knownAnswers: {
      plankton: ['crocodile', 'alligator', 'snake', 'lizard', 'turtle', 'tortoise', 'frog', 'toad', 'iguana', 'chameleon', 'gecko', 'salamander', 'newt', 'cobra', 'python', 'rattlesnake', 'komodo dragon', 'anaconda', 'boa', 'boa constrictor'],
      too_clever: ['axolotl', 'caiman', 'gharial', 'bearded dragon', 'monitor lizard', 'skink', 'anole', 'gila monster', 'horned lizard', 'frilled lizard', 'basilisk', 'glass frog', 'poison dart frog', 'bullfrog', 'tree frog', 'tadpole', 'hellbender', 'mudpuppy', 'caecilian', 'snapping turtle', 'leatherback', 'terrapin', 'viper', 'mamba', 'black mamba', 'taipan', 'copperhead', 'cottonmouth', 'garter snake', 'corn snake'],
      schooler: ['tuatara', 'slow worm', 'glass lizard', 'legless lizard', 'amphisbaenian', 'worm lizard', 'tegu', 'uromastyx', 'chuckwalla', 'blue-tongued skink', 'thorny devil', 'moloch', 'tokay gecko', 'leopard gecko', 'crested gecko', 'day gecko', 'leaf-tailed gecko', 'flying dragon', 'draco', 'marine iguana', 'galapagos tortoise', 'aldabra tortoise', 'sulcata', 'box turtle', 'red-eared slider', 'painted turtle', 'softshell turtle', 'matamata', 'alligator snapping turtle', 'pig-nosed turtle', 'african bullfrog', 'goliath frog', 'pacman frog', 'horned frog', 'surinam toad', 'cane toad', 'fire-bellied toad', 'spadefoot toad', 'coqui', 'spring peeper', 'wood frog', 'red-eyed tree frog', 'tiger salamander', 'spotted salamander', 'fire salamander', 'japanese giant salamander', 'chinese giant salamander', 'olm', 'siren', 'amphiuma', 'eastern newt', 'rough-skinned newt'],
      rare: ['gavial', 'false gharial', 'tomistoma', 'dwarf crocodile', 'orinooco crocodile', 'orinoco crocodile', 'mugger crocodile', 'spectacled caiman', 'black caiman', 'perentie', 'lace monitor', 'nile monitor', 'emerald tree monitor', 'earless monitor', 'lanthanotus', 'beaded lizard', 'shingleback', 'prehensiile-tailed skink', 'armadillo girdled lizard', 'sungazer', 'plated lizard', 'caiman lizard', 'crocodile skink', 'sailfin lizard', 'water dragon', 'emerald tree boa', 'green tree python', 'reticulated python', 'burmese python', 'gaboon viper', 'bushmaster', 'fer-de-lance', 'boomslang', 'hognose', 'indigo snake', 'king cobra', 'spitting cobra', 'sea krait', 'yellow-bellied sea snake', 'elephant trunk snake', 'tentacled snake', 'threadsnake', 'blindsnake', 'sunbeam snake', 'pipe snake'],
      deep_cut: ['tuatara', 'earless monitor', 'lanthanotus', 'olm', 'proteus', 'amphiuma', 'hellbender', 'matamata', 'pig-nosed turtle', 'fly river turtle', 'cantor giant softshell', 'ploughshare tortoise', 'spider tortoise', 'pancake tortoise', 'radiata tortoise', 'hairy frog', 'wolverine frog', 'purple frog', 'nasikabatrachus', 'turtle frog', 'rain frog', 'desert rain frog', 'darwin frog', 'gastric-brooding frog', 'wallace flying frog', 'mossy frog', 'tombstone frog', 'tigrina', 'talamanca', 'caecilian', 'atretium', 'boiga', 'draco volans', 'uroplatus'],
      one_in_a_krillion: ['tuatara', 'earless monitor', 'lanthanotus', 'nasikabatrachus', 'purple frog', 'matamata', 'olm', 'gastric-brooding frog', 'tentacled snake', 'sunbeam snake', 'hairy frog', 'pancake tortoise', 'amphiuma', 'tomistoma'],
    },
  },
  {
    id: 'wild-mammal',
    text: 'Name a wild mammal',
    category: 'nature_ocean',
    hint: 'Land, tree, or marine mammal (non-domesticated)',
    samplePlankton: 'Lion',
    sampleKrillion: 'Saola',
    knownAnswers: {
      plankton: ['lion', 'tiger', 'bear', 'elephant', 'giraffe', 'zebra', 'wolf', 'fox', 'deer', 'monkey', 'gorilla', 'chimpanzee', 'kangaroo', 'koala', 'panda', 'whale', 'dolphin', 'cheetah', 'leopard', 'hippo', 'hippopotamus', 'rhino', 'rhinoceros', 'squirrel', 'raccoon', 'bat', 'otter', 'seal', 'moose'],
      too_clever: ['platypus', 'echidna', 'capybara', 'narwhal', 'pangolin', 'axolotl', 'sloth', 'anteater', 'armadillo', 'meerkat', 'lemur', 'red panda', 'wombat', 'quokka', 'tasmanian devil', 'hyena', 'jaguar', 'snow leopard', 'lynx', 'bobcat', 'cougar', 'puma', 'wolverine', 'badger', 'honey badger', 'hedgehog', 'porcupine', 'beaver', 'manatee', 'walrus', 'orca', 'beluga', 'bison', 'buffalo', 'elk', 'caribou', 'reindeer', 'gazelle', 'antelope', 'baboon', 'orangutan'],
      schooler: ['okapi', 'tapir', 'aardvark', 'aardwolf', 'fossa', 'binturong', 'bearcat', 'kinkajou', 'coati', 'coatimundi', 'civet', 'genet', 'mongoose', 'marten', 'fisher', 'stoat', 'ermine', 'weasel', 'mink', 'ferret', 'polecat', 'skunk', 'zorilla', 'cacomistle', 'ringtail', 'ocelot', 'margay', 'serval', 'caracal', 'jaguarundi', 'clouded leopard', 'pallas cat', 'manul', 'sand cat', 'fishing cat', 'dhole', 'dingo', 'jackal', 'coyote', 'fennec fox', 'arctic fox', 'maned wolf', 'bush dog', 'african wild dog', 'painted wolf', 'tarsier', 'loris', 'slow loris', 'bushbaby', 'galago', 'aye-aye', 'indri', 'sifaka', 'marmoset', 'tamarin', 'capuchin', 'howler monkey', 'spider monkey', 'macaque', 'mandrill', 'gelada', 'gibbon', 'bonobo', 'dugong', 'vaquita', 'ibex', 'chamois', 'oryx', 'kudu', 'eland', 'wildebeest', 'gnu', 'impala', 'springbok', 'dik-dik', 'pronghorn', 'vicuna', 'guanaco', 'peccary', 'warthog', 'babirusa', 'wild boar', 'hyrax', 'pika', 'marmot', 'groundhog', 'prairie dog', 'chinchilla', 'agouti', 'paca', 'nutria', 'coypu', 'muskrat', 'lemming', 'vole', 'gerbil', 'jerboa', 'dormouse', 'flying squirrel', 'sugar glider', 'wallaby', 'possum', 'opossum', 'bandicoot', 'bilby', 'quoll', 'numbat', 'tree kangaroo'],
      rare: ['saola', 'kudu', 'gerenuk', 'saiga', 'takin', 'markhor', 'nilgai', 'blackbuck', 'klipspringer', 'sitatunga', 'bongo', 'nyala', 'hartebeest', 'topi', 'addax', 'scimitar oryx', 'chevrotain', 'mouse deer', 'muntjac', 'water deer', 'pudu', 'huemul', 'barasingha', 'pere davids deer', 'musk deer', 'muskox', 'gaur', 'banteng', 'anoa', 'kouprey', 'spectacled bear', 'sun bear', 'sloth bear', 'moon bear', 'kodiak bear', 'spirit bear', 'colugo', 'flying lemur', 'treeshrew', 'elephant shrew', 'sengi', 'tenrec', 'golden mole', 'star-nosed mole', 'desman', 'solenodon', 'shrew', 'moonrat', 'gymnure', 'mara', 'patagonian mara', 'viscacha', 'tuco-tuco', 'gundi', 'springhare', 'naked mole rat', 'rock hyrax', 'tree hyrax', 'cuscus', 'cuscuses', 'phascogale', 'dunnart', 'antechinus', 'potaroo', 'potoroo', 'bettong', 'pademelon', 'monito del monte', 'yapok', 'water opossum'],
      deep_cut: ['saola', 'solenodon', 'desman', 'colugo', 'sengi', 'yapok', 'monito del monte', 'numbat', 'bilby', 'babirusa', 'gerenuk', 'saiga', 'takin', 'markhor', 'chevrotain', 'pudu', 'anoa', 'kouprey', 'vaquita', 'irrawaddy dolphin', 'amazon river dolphin', 'boto', 'baiji', 'franciscana', 'cuviers beaked whale', 'strap-toothed whale', 'pygmy right whale', 'hooded seal', 'ribbon seal', 'ross seal', 'crabeater seal', 'weddell seal', 'leopard seal', 'monk seal', 'kodkod', 'guigna', 'oncilla', 'marbled cat', 'bay cat', 'flat-headed cat', 'rusty-spotted cat', 'black-footed cat', 'andean mountain cat', 'chinese mountain cat', 'iriomote cat', 'tayra', 'grison', 'patagonian weasel', 'lybica', 'linsang', 'owstons civet', 'otter civet', 'fanaloka', 'eupleres', 'vontsira'],
      one_in_a_krillion: ['saola', 'solenodon', 'monito del monte', 'yapok', 'desman', 'colugo', 'kodkod', 'guigna', 'fanaloka', 'eupleres', 'vontsira', 'kouprey', 'anoa', 'ribbon seal', 'irrawaddy dolphin'],
    },
  },
  {
    id: 'boat-ship-type',
    text: 'Name a type of boat or ship',
    category: 'culture_everyday',
    hint: 'Modern, sailing, working, or historical vessel',
    samplePlankton: 'Sailboat',
    sampleKrillion: 'Xebec',
    knownAnswers: {
      plankton: ['sailboat', 'yacht', 'canoe', 'kayak', 'rowboat', 'speedboat', 'motorboat', 'cruise ship', 'ferry', 'submarine', 'battleship', 'aircraft carrier', 'pirate ship', 'tugboat', 'houseboat', 'raft', 'cargo ship', 'tanker', 'barge', 'pontoon'],
      too_clever: ['catamaran', 'trimaran', 'gondola', 'galleon', 'frigate', 'destroyer', 'cruiser', 'corvette', 'schooner', 'sloop', 'dinghy', 'skiff', 'trawler', 'icebreaker', 'hovercraft', 'hydrofoil', 'airboat', 'jet ski', 'steamboat', 'paddlewheeler', 'junk', 'sampan', 'viking longship', 'longship', 'trireme', 'galley'],
      schooler: ['brig', 'brigantine', 'barque', 'bark', 'barquentine', 'clipper', 'ketch', 'yawl', 'cutter', 'catboat', 'lugger', 'dory', 'wherry', 'punt', 'coracle', 'currach', 'umiak', 'baidarka', 'outrigger', 'proa', 'catboat', 'dhow', 'felucca', 'caravel', 'carrack', 'cog', 'knarr', 'drakkar', 'bireme', 'quinquereme', 'dreadnought', 'ironclad', 'monitor', 'minesweeper', 'gunboat', 'pt boat', 'u-boat', 'liberty ship', 'roro', 'container ship', 'bulk carrier', 'dredger', 'pilot boat', 'lifeboat', 'tender', 'pinnace', 'launch', 'runabout', 'cabin cruiser', 'bowrider', 'jon boat', 'bass boat', 'drift boat', 'narrowboat', 'canal boat'],
      rare: ['xebec', 'chebec', 'tartane', 'polacca', 'snow', 'pink', 'fluyt', 'flyboat', 'hoy', 'bilander', 'buss', 'dogger', 'smack', 'hooker', 'galway hooker', 'yole', 'coble', 'shrimp boat', 'lugger', 'chasse-maree', 'felucca', 'baghlah', 'sambuk', 'boom', 'shuai', 'bateel', 'pinisi', 'phinisi', 'prahu', 'lorcha', 'kobukson', 'turtle ship', 'atakebune', 'sekibune', 'waka', 'vaka', 'drua', 'camakau', 'tepukei', 'balsa', 'caballito de totora', 'reed boat', 'mokoro', 'pirogue', 'dugout', 'bateau', 'mackinaw boat', 'sharpy', 'sharpie', 'skipjack', 'bugeye', 'pungy', 'friendship sloop', 'herreshoff', 'sandbagger', 'scow', 'garvey', 'sneakbox', 'barnegat sneakbox'],
      deep_cut: ['xebec', 'fluyt', 'polacca', 'bilander', 'pinisi', 'kobukson', 'galway hooker', 'chasse-maree', 'baghlah', 'drua', 'tepukei', 'mokoro', 'bugeye', 'pungy', 'barnegat sneakbox', 'coble', 'coracle', 'currach', 'tartane', 'whaler', 'east indiaman', 'man-of-war', 'ship of the line', 'bomb vessel', 'fireship', 'q-ship', 'blockade runner', 'turtle ship', 'atakebune', 'panokseon', 'nydamskip', 'oseberg', 'birlinn', 'lymphad', 'galeass', 'galiot', 'fusta', 'felucca', 'trabaccolo', 'bragozzo', 'burchio', 'sandolo', 'caorlina'],
      one_in_a_krillion: ['xebec', 'bilander', 'fluyt', 'pinisi', 'bugeye', 'pungy', 'barnegat sneakbox', 'tepukei', 'birlinn', 'lymphad', 'trabaccolo', 'bragozzo', 'panokseon', 'chasse-maree', 'baghlah'],
    },
  },
  {
    id: 'dance-style',
    text: 'Name a style of dance',
    category: 'culture_everyday',
    hint: 'Ballroom, street, classical, folk, or club dance',
    samplePlankton: 'Ballet',
    sampleKrillion: 'Schuhplattler',
    knownAnswers: {
      plankton: ['ballet', 'salsa', 'tango', 'waltz', 'hip hop', 'hip-hop', 'breakdance', 'breakdancing', 'tap', 'tap dance', 'jazz', 'swing', 'disco', 'flamenco', 'cha-cha', 'cha cha', 'rumba', 'samba', 'polka', 'square dance', 'line dance', 'contemporary', 'modern'],
      too_clever: ['foxtrot', 'quickstep', 'jive', 'paso doble', 'viennese waltz', 'bachata', 'merengue', 'cumbia', 'mambo', 'lindy hop', 'charleston', 'jitterbug', 'bolero', 'hula', 'belly dance', 'irish step', 'riverdance', 'kathak', 'bharatanatyam', 'bollywood', 'voguing', 'vogue', 'krumping', 'popping', 'locking', 'waacking', 'shuffle', 'melbourne shuffle', 'twerking', 'macarena', 'twist', 'floss', 'moonwalk'],
      schooler: ['bossa nova', 'forro', 'capoeira', 'kizomba', 'zouk', 'reggaeton', 'dembow', 'soca', 'dancehall', 'afrobeats', 'amapiano', 'azonto', 'gwara gwara', 'gumboot', 'kpanlogo', 'dabke', 'hora', 'syrtaki', 'sirtaki', 'hasapiko', 'zeibekiko', 'tarantella', 'pizzica', 'fandango', 'sevillanas', 'sardana', 'jota', 'bolero', 'mazurka', 'krakowiak', 'polonaise', 'csardas', 'czardas', 'hopak', 'kazachok', 'kalinka', 'khorovod', 'lezginka', 'kolo', 'halay', 'ceilidh', 'highland fling', 'morris dance', 'clogging', 'buck dancing', 'flatfooting', 'two-step', 'west coast swing', 'east coast swing', 'balboa', 'shag', 'carolina shag', 'collegiate shag', 'hustle', 'lambada', 'maxixe', 'milonga', 'chacarera', 'cueca', 'marinera', 'jarabe tapatio', 'zapateado', 'danzon', 'son', 'guaguanco', 'timba', 'kuchipudi', 'odissi', 'kathakali', 'manipuri', 'mohiniyattam', 'bhangra', 'garba', 'dandiya', 'ghoomar', 'kabuki', 'noh', 'butoh', 'bon odori', 'tinikling', 'pandanggo', 'haka', 'siva', 'ori tahiti'],
      rare: ['schuhplattler', 'landler', 'zwiefacher', 'polska', 'hambo', 'schottische', 'hallingsdans', 'halling', 'springar', 'gangar', 'furlana', 'saltarello', 'galliard', 'pavane', 'allemande', 'courante', 'sarabande', 'gigue', 'minuet', 'gavotte', 'bourree', 'rigaudon', 'passepied', 'chaconne', 'passacaglia', 'cotillion', 'quadrille', 'contra dance', 'ecossaise', 'redowa', 'galop', 'cancan', 'cakewalk', 'black bottom', 'big apple', 'shim sham', 'peabody', 'castle walk', 'turkey trot', 'grizzly bear', 'bunny hug', 'boogaloo', 'turfing', 'jookin', 'memphis jookin', 'footwork', 'chicago footwork', 'jersey club', 'baltimore club', 'flexing', 'bone breaking', 'tutting', 'electro', 'tecktonik', 'hakken', 'jumpstyle', 'hardstyle', 'skanking', 'pogo', 'headbanging', 'mosh'],
      deep_cut: ['schuhplattler', 'zwiefacher', 'butoh', 'tinikling', 'lezginka', 'zeibekiko', 'pizzica', 'sardana', 'krakowiak', 'csardas', 'hopak', 'mohiniyattam', 'sattriya', 'lavani', 'chhau', 'yakshagana', 'legong', 'kecak', 'barong', 'pendet', 'joged', 'apsara', 'ramvong', 'khon', 'lion dance', 'dragon dance', 'yangge', 'fan dance', 'buchaechum', 'talchum', 'salpuri', 'ganggangsullae', 'kagura', 'bugaku', 'awa odori', 'yosakoi', 'soran bushi', 'zamacueca', 'festejo', 'lundu', 'frevo', 'maracatu', 'carimbo', 'candombe', 'malambo', 'gato', 'zamba', 'chamame', 'joropo', 'tamborito', 'punta', 'bele', 'beguine', 'kompa', 'konpa', 'gwoka', 'bomba', 'plena', 'sega', 'maloya', 'marrabenta', 'kuduro', 'ndombolo', 'soukous', 'coupe-decale', 'mapouka', 'adumu', 'indlamu', 'isicatamiya', 'pantsula'],
      one_in_a_krillion: ['schuhplattler', 'zwiefacher', 'ganggangsullae', 'salpuri', 'sattriya', 'zeibekiko', 'pizzica', 'furlana', 'saltarello', 'maloya', 'gwoka', 'malambo', 'joropo', 'kuduro', 'pantsula', 'adumu'],
    },
  },
  {
    id: 'martial-art',
    text: 'Name a martial art or combat sport',
    category: 'culture_everyday',
    hint: 'Striking, grappling, weapon, or traditional system',
    samplePlankton: 'Karate',
    sampleKrillion: 'Silambam',
    knownAnswers: {
      plankton: ['karate', 'judo', 'taekwondo', 'kung fu', 'boxing', 'wrestling', 'mma', 'kickboxing', 'jiu-jitsu', 'bjj', 'brazilian jiu-jitsu', 'muay thai', 'fencing', 'sumo', 'tai chi'],
      too_clever: ['aikido', 'krav maga', 'capoeira', 'kendo', 'wing chun', 'ninjutsu', 'hapkido', 'jeets kune do', 'jeet kune do', 'sambo', 'savate', 'wushu', 'shaolin', 'kyokushin', 'shotokan', 'greco-roman wrestling', 'freestyle wrestling', 'catch wrestling', 'pankration'],
      schooler: ['eskrima', 'arnis', 'kali', 'pencak silat', 'silat', 'lethwei', 'pradal serey', 'muay boran', 'sanda', 'sanshou', 'baguazhang', 'xingyiquan', 'bajiquan', 'hung gar', 'choy li fut', 'mantis kung fu', 'white crane', 'shuai jiao', 'chin na', 'iaido', 'iaijutsu', 'kenjutsu', 'kyudo', 'naginatajutsu', 'sojutsu', 'bojutsu', 'jujutsu', 'kobudo', 'shorin-ryu', 'goju-ryu', 'tang soo do', 'kuk sool won', 'taekkyeon', 'ssireum', 'kalaripayattu', 'gatka', 'kushti', 'pehlwani', 'vovinam', 'bokator', 'systema', 'combat sambo', 'glima', 'hema', 'bartitsu', 'singlestick', 'la canne', 'dambe', 'laamb', 'nuba wrestling', 'oil wrestling', 'yagli gures', 'kurash', 'bokh', 'mongolian wrestling', 'luta livre', 'vale tudo'],
      rare: ['silambam', 'varma kalai', 'malla-yuddha', 'thang-ta', 'musti-yuddha', 'adimurai', 'mardani khel', 'shastar vidiya', 'bando', 'banshay', 'naban', 'krabi-krabong', 'muay lao', 'tomoi', 'kuntau', 'tarung derajat', 'bakti negara', 'sipa', 'yaw-yan', 'sikaran', 'dumog', 'buno', 'kino mutai', 'panantukan', 'subak', 'shippalgi', 'kumdo', 'haidong gumdo', 'hanko', 'shorinji kempo', 'nippon kempo', 'daito-ryu', 'katori shinto-ryu', 'yagyu shinkage-ryu', 'niten ichi-ryu', 'jodo', 'tantojutsu', 'kusarigamajutsu', 'shurikenjutsu', 'hojojutsu', 'bajutsu', 'suieijutsu', 'okichitaw', 'kapu kuialua', 'lua', 'mau rakau', 'coreeda', 'schwingen', 'gouren', 'backhold', 'cornish wrestling', 'cumberland wrestling', 'devon wrestling', 'lancashire wrestling', 'collar and elbow', 'bataireacht', 'jogo do pau', 'zipota', 'lucha canaria', 'lucha leonesa', 'trinta', 'cestus', 'moraingy', 'engolo', 'ngolo', 'donga', 'tahtib', 'matrak', 'varzesh-e bastani', 'zurkhaneh', 'chidaoba', 'kokh', 'alysh', 'koresh', 'gulesh'],
      deep_cut: ['silambam', 'thang-ta', 'adimurai', 'krabi-krabong', 'yaw-yan', 'sikaran', 'dumog', 'kino mutai', 'taekkyeon', 'ssireum', 'glima', 'bartitsu', 'schwingen', 'gouren', 'bataireacht', 'jogo do pau', 'lucha canaria', 'moraingy', 'engolo', 'tahtib', 'matrak', 'chidaoba', 'okichitaw', 'kapu kuialua', 'mau rakau', 'hojojutsu', 'kusarigamajutsu', 'varma kalai', 'naban', 'shastar vidiya'],
      one_in_a_krillion: ['silambam', 'adimurai', 'thang-ta', 'kino mutai', 'bataireacht', 'jogo do pau', 'moraingy', 'engolo', 'tahtib', 'chidaoba', 'kapu kuialua', 'okichitaw', 'hojojutsu', 'gouren', 'schwingen'],
    },
  },
  {
    id: 'soup-stew',
    text: 'Name a soup or stew from around the world',
    category: 'culture_everyday',
    hint: 'Broth, chowder, bisque, ramen, or regional stew',
    samplePlankton: 'Chicken noodle soup',
    sampleKrillion: 'Cullen skink',
    knownAnswers: {
      plankton: ['chicken noodle', 'chicken noodle soup', 'tomato soup', 'ramen', 'pho', 'chili', 'clam chowder', 'french onion', 'french onion soup', 'minestrone', 'miso soup', 'miso', 'beef stew', 'broccoli cheddar', 'gumbo', 'split pea', 'lentil soup', 'potato soup', 'vegetable soup'],
      too_clever: ['borscht', 'gazpacho', 'bouillabaisse', 'goulash', 'tom yum', 'tom kha', 'laksa', 'bisque', 'lobster bisque', 'corn chowder', 'jambalaya', 'etouffee', 'matzo ball', 'wonton soup', 'hot and sour', 'egg drop', 'udon', 'posole', 'pozole', 'menudo', 'tortilla soup', 'chowder', 'vichyssoise', 'wedding soup', 'italian wedding'],
      schooler: ['cioppino', 'ribollita', 'stracciatella', 'pasta e fagioli', 'zuppa toscana', 'avgolemono', 'fasolada', 'mulligatawny', 'rasam', 'sambar', 'dal', 'nihari', 'haleem', 'sinigang', 'tinola', 'bulalo', 'nilaga', 'batchoy', 'soto', 'rawon', 'bakso', 'sayur asem', 'bak kut teh', 'bun bo hue', 'canh chua', 'kimchi jjigae', 'doenjang jjigae', 'sundubu jjigae', 'samgyetang', 'seolleongtang', 'galbitang', 'miyeokguk', 'tteokguk', 'tonjiru', 'ozoni', 'chankonabe', 'oden', 'sukiyaki', 'shabu-shabu', 'caldo verde', 'sopa de ajo', 'salmorejo', 'fabada', 'cocido', 'pot-au-feu', 'cassoulet', 'consomme', 'pistou', 'garbure', 'waterzooi', 'carbonnade', 'erwtensoep', 'snert', 'kartoffelsuppe', 'eintopf', 'gulaschsuppe', 'solyanka', 'okroshka', 'ukha', 'shchi', 'rassolnik', 'zurek', 'barszcz', 'flaki', 'bigos', 'kharcho', 'chakhokhbili', 'lagman', 'shorba', 'harira', 'chorba', 'molokhia', 'egusi', 'pepper soup', 'groundnut soup', 'maafe', 'yassa', 'callaloo', 'sancocho', 'ajiaco', 'locro', 'chupe', 'moqueca', 'feijoada', 'birria', 'caldo de res', 'albondigas', 'cullen skink', 'cock-a-leekie', 'scotch broth', 'irish stew', 'coddle', 'cawl', 'lobscouse', 'scouse', 'burgoo', 'brunswick stew', 'booyah'],
      rare: ['cullen skink', 'cock-a-leekie', 'waterzooi', 'garbure', 'zurek', 'solyanka', 'okroshka', 'ukha', 'rassolnik', 'kharcho', 'avgolemono', 'ribollita', 'acquacotta', 'cacciucco', 'brodetto', 'caldeirada', 'acorda', 'marmitako', 'porrusalda', 'ajoblanco', 'esquixada', 'olla podrida', 'puchero', 'tarator', 'shkembe', 'ciorba', 'ciorba de burta', 'halaszle', 'jokai', 'kulajda', 'cesnecka', 'kapustnica', 'kalakeitto', 'lohikeitto', 'hernekeitto', 'artsoppa', 'nyponsoppa', 'blabarssoppa', 'beta', 'kjotsupa', 'frikassee', 'labskaus', 'pichelsteiner', 'fladlesuppe', 'leberknodelsuppe', 'graubundner gerstensuppe', 'basler mehlsuppe', 'busecca', 'kash', 'khash', 'piti', 'bozbash', 'dushbara', 'ash reshteh', 'abgoosht', 'dizi', 'fesenjan', 'ghormeh sabzi', 'ezogelin', 'mercimek', 'yayla corbasi', 'iskembe', 'tarhana', 'kibbeh hamda', 'bissara', 'lablabi', 'romazava', 'koki', 'afang', 'ogbono', 'banga', 'oha', 'ewedu', 'tuo zaafi', 'cachupa', 'fanessca', 'fanesca', 'encebollado', 'seco', 'patasca', 'aguadito', 'parihuela', 'cazuela', 'carbonada', 'tacaca', 'vatapa', 'caruru', 'maniçoba', 'manicoba', 'mondongo', 'changua', 'caldo tlalpeno', 'mole de olla', 'chilpachole', 'sopa de lima', 'tapado', 'rundown', 'oil down', 'bouyon', 'soup joumou', 'keshi yena'],
      deep_cut: ['cullen skink', 'kulajda', 'tarhana', 'ash reshteh', 'ezogelin', 'dushbara', 'halaszle', 'lohikeitto', 'nyponsoppa', 'kjotsupa', 'acquacotta', 'cacciucco', 'marmitako', 'ajoblanco', 'fanesca', 'encebollado', 'tacaca', 'manicoba', 'changua', 'soup joumou', 'oil down', 'romazava', 'lablabi', 'bissara', 'ogbono', 'khash', 'shkembe', 'cesnecka', 'kapustnica', 'basler mehlsuppe', 'pichelsteiner', 'coddle', 'cawl', 'lobscouse', 'booyah', 'batchoy', 'rawon', 'canh chua', 'chankonabe', 'tonjiru', 'zuppa gallurese'],
      one_in_a_krillion: ['cullen skink', 'kulajda', 'nyponsoppa', 'fanesca', 'tacaca', 'manicoba', 'changua', 'soup joumou', 'dushbara', 'basler mehlsuppe', 'booyah', 'acquacotta', 'romazava', 'shkembe', 'cawl'],
    },
  },
  {
    id: 'kitchen-utensil',
    text: 'Name a kitchen tool or utensil',
    category: 'culture_everyday',
    hint: 'Hand tool, gadget, or cookware item',
    samplePlankton: 'Spoon',
    sampleKrillion: 'Chinois',
    knownAnswers: {
      plankton: ['spoon', 'fork', 'knife', 'spatula', 'whisk', 'ladle', 'tongs', 'peeler', 'grater', 'colander', 'strainer', 'rolling pin', 'cutting board', 'can opener', 'corkscrew', 'measuring cup', 'measuring spoon', 'frying pan', 'pot', 'blender', 'toaster', 'mixer'],
      too_clever: ['mandoline', 'microplane', 'mortar and pestle', 'garlic press', 'zester', 'melon baller', 'baster', 'turkey baster', 'sieve', 'sifter', 'ricer', 'potato ricer', 'masher', 'potato masher', 'pastry brush', 'basting brush', 'slotted spoon', 'wooden spoon', 'skimmer', 'spider', 'wok', 'dutch oven', 'cast iron', 'cleaver', 'santoku', 'paring knife', 'bread knife', 'chef knife', 'kitchen shears', 'pizza cutter', 'bottle opener', 'nutcracker', 'ice cream scoop', 'funnel', 'thermometer', 'meat thermometer', 'timer', 'scale', 'colander'],
      schooler: ['chinois', 'chinoise', 'tamis', 'drum sieve', 'food mill', 'mouli', 'benriner', 'mezzaluna', 'ulU', 'ulu', 'bench scraper', 'dough scraper', 'bowl scraper', 'offset spatula', 'fish spatula', 'pelican', 'palette knife', 'cake tester', 'pastry blender', 'dough whisk', 'danish dough whisk', 'lame', 'bread lame', 'banneton', 'proofing basket', 'couche', 'peel', 'pizza peel', 'tortilla press', 'pasta maker', 'chitarra', 'garganelli board', 'gnocchi board', 'corzetti stamp', 'ravioli stamp', 'spurtle', 'molinillo', 'chasen', 'bamboo whisk', 'suribachi', 'surikogi', 'molcajete', 'tejolote', 'metate', 'mano', 'tagine', 'comal', 'tawa', 'tadka pan', 'ebelskiver pan', 'madeleine pan', 'bundt pan', 'springform', 'ramekin', 'cocotte', 'bain-marie', 'double boiler', 'saucepans', 'saucier', 'rondeau', 'braisier', 'roasting pan', 'broiler pan', 'griddle', 'plancha', 'steamer', 'bamboo steamer', 'couscoussier', 'pressure cooker', 'instant pot', 'slow cooker', 'sous vide', 'immersion blender', 'hand blender', 'stick blender', 'food processor', 'stand mixer', 'juicer', 'reamer', 'citrus reamer', 'citrus press', 'apple corer', 'cherry pitter', 'strawberry huller', 'egg slicer', 'egg separator', 'egg piercer', 'egg cup', 'butter dish', 'butter bell', 'butter curler', 'cheese wire', 'cheese plane', 'ostehovel', 'cheese knife', 'girolle', 'truffle shaver', 'oyster knife', 'shucker', 'clam knife', 'lobster cracker', 'seafood fork', 'snail tongs', 'escargot fork', 'crab mallet', 'meat tenderizer', 'meat mallet', 'jaccard', 'kitchen twine', 'trussing needle', 'larding needle', 'skewer', 'salamander', 'blowtorch', 'culinary torch', 'smoking gun', 'whipping siphon', 'isi whipper', 'dehydrator', 'ice cream maker', 'waffle iron', 'pizzelle iron', 'krispie', 'crepe spreader', 'rozell'],
      rare: ['chinois', 'tamis', 'mezzaluna', 'spurtle', 'molinillo', 'suribachi', 'molcajete', 'banneton', 'bread lame', 'girolle', 'ostehovel', 'cheese plane', 'rozell', 'tadka pan', 'couscoussier', 'ebelskiver pan', 'danish dough whisk', 'jaccard', 'larding needle', 'trussing needle', 'egg piercer', 'butter curler', 'butter bell', 'bean frencher', 'pea sheller', 'corn zipper', 'pineapple corer', 'avocado slicer', 'herb stripper', 'herb scissors', 'chive scissors', 'parisienne scoop', 'tourné knife', 'tourne knife', 'bird beak knife', 'boning knife', 'fillet knife', 'nakiri', 'usuba', 'deba', 'yanagiba', 'gyuto', 'kiritsuke', 'honesuki', 'sujihiki', 'petty knife', 'flesh fork', 'carving fork', 'gravy separator', 'fat separator', 'oil mister', 'dropper', 'pipette', 'squeeze bottle', 'dredger', 'flour duster', 'sugar shaker', 'spice grinder', 'pepper mill', 'nutmeg grater', 'ginger grater', 'oroshigane', 'wasabi grater', 'samegawa', 'grater plate', 'spatzle maker', 'spaetzle press', 'cookie press', 'spritz press', 'piping bag', 'pastry bag', 'coupler', 'piping tip', 'turntable', 'cake comb', 'fondant smoother', 'sugar thermometer', 'candy thermometer', 'deep fry thermometer', 'hydrometer', 'refractometer', 'saccharometer', 'oven thermometer', 'infrared thermometer', 'silpat', 'baking steel', 'baking stone', 'pie weights', 'pie bird', 'pie funnel', 'lattice roller', 'dough docker', 'crimper', 'empanada press', 'dumpling press', 'musubi mold', 'onigiri mold', 'makisu', 'sushi mat', 'hangiri', 'shamoji', 'rice paddle', 'rice washer', 'colander', 'salad spinner', 'herb keeper', 'lettuce knife', 'krinkle cutter', 'crinkle cutter', 'spiralizer', 'julienne peeler', 'y-peeler', 'swivel peeler', 'lancashire peeler', 'asparagus peeler', 'chestnut knife', 'marrons', 'sugar nips', 'sugar tongs', 'tea infuser', 'tea strainer', 'tea ball', 'matcha scoop', 'chashaku', 'kyusu', 'cezve', 'ibrik', 'moka pot', 'chemex', 'aeropress', 'french press', 'siphon', 'percolator', 'espresso tamper', 'portafilter', 'knock box', 'milk frother', 'pitcher', 'jigger', 'hawthorne strainer', 'julep strainer', 'bar spoon', 'muddler', 'channel knife', 'lewis bag', 'ice pick', 'ice mallet', 'cork puller', 'ah-so', 'waiters friend', 'champagne saber', 'foil cutter', 'decanter', 'aerator', 'wine stopper', 'vacu vin'],
      deep_cut: ['chinois', 'tamis', 'spurtle', 'molinillo', 'girolle', 'ostehovel', 'rozell', 'bread lame', 'banneton', 'suribachi', 'oroshigane', 'samegawa', 'shamoji', 'makisu', 'hangiri', 'chashaku', 'chasen', 'pie bird', 'dough docker', 'bean frencher', 'tourne knife', 'yanagiba', 'usuba', 'deba', 'nakiri', 'honesuki', 'saucier', 'rondeau', 'couscoussier', 'cezve', 'ibrik', 'ah-so', 'hawthorne strainer', 'lewis bag', 'channel knife', 'sugar nips', 'larding needle', 'jaccard', 'corzetti stamp', 'chitarra', 'mouli', 'benriner', 'ulu'],
      one_in_a_krillion: ['chinois', 'tamis', 'spurtle', 'girolle', 'rozell', 'ostehovel', 'oroshigane', 'samegawa', 'hangiri', 'pie bird', 'dough docker', 'bean frencher', 'larding needle', 'corzetti stamp', 'sugar nips', 'ah-so'],
    },
  },
];

export const PROMPTS: CuratedPrompt[] = [
  ...BASE_PROMPTS,
  ...EXTRA_PROMPTS,
  ...EXPANDED_PROMPTS,
];

function cryptoRandomFloat(): number {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    cryptoObj.getRandomValues(buf);
    return buf[0] / 4294967296;
  }
  return Math.random();
}

export function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(cryptoRandomFloat() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const RECENT_PROMPT_HISTORY_KEY = 'krillion_recent_prompt_ids_v1';
const LAST_OPENING_PROMPT_KEY = 'krillion_last_opening_prompt_v1';
const MAX_RECENT_HISTORY = 120;
let memoryRecentIds: string[] = [];
let memoryLastOpeningId: string | null = null;

function getLastOpeningPromptId(): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const val = window.localStorage.getItem(LAST_OPENING_PROMPT_KEY);
      if (val) return val;
    }
  } catch {
    // ignore storage errors
  }
  return memoryLastOpeningId;
}

function setLastOpeningPromptId(id: string): void {
  memoryLastOpeningId = id;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LAST_OPENING_PROMPT_KEY, id);
    }
  } catch {
    // ignore storage errors
  }
}

function getRecentPromptIds(): string[] {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(RECENT_PROMPT_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((x): x is string => typeof x === 'string').slice(-MAX_RECENT_HISTORY);
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return memoryRecentIds;
}

export function rememberPromptIds(ids: string[]): void {
  const cleanIds = ids.filter((id) => typeof id === 'string' && id.length > 0 && !id.startsWith('ai-'));
  if (cleanIds.length === 0) return;
  const merged = [...getRecentPromptIds(), ...cleanIds];
  const deduped: string[] = [];
  const seen = new Set<string>();
  for (let i = merged.length - 1; i >= 0; i--) {
    if (!seen.has(merged[i])) {
      seen.add(merged[i]);
      deduped.unshift(merged[i]);
    }
  }
  const trimmed = deduped.slice(-MAX_RECENT_HISTORY);
  memoryRecentIds = trimmed;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(RECENT_PROMPT_HISTORY_KEY, JSON.stringify(trimmed));
    }
  } catch {
    // ignore storage errors
  }
}

export function markPromptSeen(id: string): void {
  if (!id || id.startsWith('ai-')) return;
  rememberPromptIds([id]);
}

/**
 * Stratified category-interleaved crypto Fisher-Yates:
 * Shuffles every category independently, then emits randomized category blocks
 * while preventing identical categories from colliding at block boundaries.
 */
function stratifiedCategoryInterleave(pool: CuratedPrompt[]): CuratedPrompt[] {
  if (pool.length <= 1) return [...pool];

  const buckets = new Map<ThemePackId, CuratedPrompt[]>();
  for (const item of pool) {
    const list = buckets.get(item.category);
    if (list) list.push(item);
    else buckets.set(item.category, [item]);
  }

  for (const [cat, items] of buckets.entries()) {
    buckets.set(cat, fisherYatesShuffle(items));
  }

  // If the entire pool belongs to a single category (e.g., a Themed Pack), a pure crypto shuffle is already optimal
  if (buckets.size <= 1) {
    return Array.from(buckets.values())[0] ?? [];
  }

  const result: CuratedPrompt[] = [];
  while (true) {
    const activeCats = Array.from(buckets.entries())
      .filter(([, items]) => items.length > 0)
      .map(([cat]) => cat);
    if (activeCats.length === 0) break;

    const order = fisherYatesShuffle(activeCats);
    const prevCat = result.length > 0 ? result[result.length - 1].category : null;
    if (prevCat && order.length > 1 && order[0] === prevCat) {
      const swapIdx = 1 + Math.floor(cryptoRandomFloat() * (order.length - 1));
      [order[0], order[swapIdx]] = [order[swapIdx], order[0]];
    }

    for (const cat of order) {
      const nextItem = buckets.get(cat)?.pop();
      if (nextItem) result.push(nextItem);
    }
  }

  return result;
}

/**
 * Truly randomized prompt ordering:
 * 1. Tracks the last 120 seen prompts (75% of the 160-prompt vault) so fresh prompts always come first.
 * 2. Uses stratified category-interleaved crypto Fisher-Yates so categories strictly rotate without patterns.
 * 3. Guarantees consecutive dives never open with the same prompt.
 */
function pickRandomizedOrder(pool: CuratedPrompt[], extraExcludeIds: string[] = []): CuratedPrompt[] {
  const recentSet = new Set<string>([...getRecentPromptIds(), ...extraExcludeIds]);
  const fresh = stratifiedCategoryInterleave(pool.filter((p) => !recentSet.has(p.id)));
  const stale = stratifiedCategoryInterleave(pool.filter((p) => recentSet.has(p.id)));

  // Avoid a same-category seam where fresh meets stale
  if (fresh.length > 0 && stale.length > 1 && fresh[fresh.length - 1].category === stale[0].category) {
    const altIdx = stale.findIndex((p, idx) => idx > 0 && p.category !== fresh[fresh.length - 1].category);
    if (altIdx !== -1) {
      [stale[0], stale[altIdx]] = [stale[altIdx], stale[0]];
    }
  }

  const combined = [...fresh, ...stale];
  const lastOpeningId = getLastOpeningPromptId();

  if (combined.length > 1 && lastOpeningId && combined[0].id === lastOpeningId) {
    const windowMax = Math.min(12, combined.length - 1);
    const nextCat = combined[1]?.category;
    let swapIdx = -1;
    for (let i = 1; i <= windowMax; i++) {
      if (combined[i].id !== lastOpeningId && combined[i].category !== nextCat) {
        swapIdx = i;
        break;
      }
    }
    if (swapIdx === -1) {
      swapIdx = 1 + Math.floor(cryptoRandomFloat() * windowMax);
    }
    [combined[0], combined[swapIdx]] = [combined[swapIdx], combined[0]];
  }

  if (combined.length > 0) {
    setLastOpeningPromptId(combined[0].id);
    rememberPromptIds([combined[0].id]);
  }
  return combined;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Deterministic 7-prompt Daily Dive for any calendar date, balanced across all 4 categories */
export function getDailyPrompts(dateKey: string): CuratedPrompt[] {
  const diveNum = getDailyDiveNumber(dateKey);
  const rand = seededRandom(diveNum * 7919 + 1337);

  const pool = [...PROMPTS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const categories: ThemePackId[] = [
    'science_tech',
    'world_history',
    'nature_ocean',
    'culture_everyday',
  ];
  const chosen: CuratedPrompt[] = [];
  const used = new Set<string>();

  for (const cat of categories) {
    const found = pool.find((p) => p.category === cat && !used.has(p.id));
    if (found) {
      chosen.push(found);
      used.add(found.id);
    }
  }
  for (const p of pool) {
    if (chosen.length >= 7) break;
    if (!used.has(p.id)) {
      chosen.push(p);
      used.add(p.id);
    }
  }

  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  }

  return chosen;
}

export function getThemedPrompts(packId: ThemePackId, excludeIds: string[] = []): CuratedPrompt[] {
  const matching = PROMPTS.filter((p) => p.category === packId);
  return pickRandomizedOrder(matching, excludeIds);
}

export function getShuffledEndlessPrompts(excludeIds: string[] = []): CuratedPrompt[] {
  return pickRandomizedOrder(PROMPTS, excludeIds);
}

export function getRandomFallbackPrompt(excludeTexts: string[] = []): CuratedPrompt {
  const excludedNorm = new Set(excludeTexts.map((t) => t.trim().toLowerCase()));
  const available = PROMPTS.filter((p) => !excludedNorm.has(p.text.trim().toLowerCase()));
  const pool = available.length > 0 ? available : PROMPTS;
  const idx = Math.floor(cryptoRandomFloat() * pool.length);
  return pool[idx];
}

export function findPromptById(id: string): CuratedPrompt | undefined {
  return PROMPTS.find((p) => p.id === id);
}
