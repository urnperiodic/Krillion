import type { CuratedPrompt, ThemePackId } from '../types/game';
import { getDailyDiveNumber } from './ocean';

export const PROMPTS: CuratedPrompt[] = [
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
];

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

export function getThemedPrompts(packId: ThemePackId): CuratedPrompt[] {
  const matching = PROMPTS.filter((p) => p.category === packId);
  const shuffled = [...matching].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 7);
}

export function getShuffledEndlessPrompts(): CuratedPrompt[] {
  return [...PROMPTS].sort(() => Math.random() - 0.5);
}

export function findPromptById(id: string): CuratedPrompt | undefined {
  return PROMPTS.find((p) => p.id === id);
}
