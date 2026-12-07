(function () {
  'use strict';

  var CATEGORIES = {
    groceries: {
      patterns: [
        'walmart', 'target', 'costco', 'kroger', 'safeway', 'albertsons', 'publix', 'heb', 'h-e-b',
        'whole foods', 'wholefoods', 'trader joe', 'aldi', 'lidl', 'sprouts', 'wegmans', 'meijer',
        'food lion', 'giant', 'stop & shop', 'stop and shop', 'shoprite', 'piggly wiggly',
        'winn-dixie', 'winn dixie', 'bi-lo', 'food4less', 'food 4 less', 'grocery outlet',
        'fresh market', 'harris teeter', 'ralphs', 'vons', 'jewel-osco', 'jewel osco',
        'acme markets', 'market basket', 'winco', 'hy-vee', 'hy vee', 'schnucks', 'stater bros',
        'save-a-lot', 'save a lot', 'food depot', 'foodmaxx', 'smart & final', 'smart and final',
        'instacart', 'shipt', 'freshdirect', 'imperfect foods', 'thrive market', 'amazon fresh',
        'farmboy', 'loblaws', 'no frills', 'superstore', 'metro grocery', 'sobeys',
        'ranch 99', '99 ranch', 'h mart', 'hmart', 'mitsuwa', 'marukai', 'uwajimaya',
        'grocery', 'supermarket', 'food mart', 'market', 'produce', 'butcher'
      ],
      color: '#4CAF50'
    },
    dining: {
      patterns: [
        'mcdonald', 'burger king', 'wendy', 'taco bell', 'chipotle', 'chick-fil-a', 'chickfila',
        'subway', 'panera', 'panda express', 'five guys', 'in-n-out', 'in n out', 'shake shack',
        'popeyes', 'kfc', 'pizza hut', 'domino', 'papa john', 'little caesars', 'jimmy john',
        'jersey mike', 'firehouse sub', 'arby', 'sonic drive', 'jack in the box', 'whataburger',
        'raising cane', 'wingstop', 'buffalo wild', 'chili', 'applebee', 'olive garden',
        'red lobster', 'outback', 'texas roadhouse', 'cracker barrel', 'ihop', 'denny',
        'waffle house', 'cheesecake factory', 'ruth chris', 'morton', 'capital grille',
        'doordash', 'grubhub', 'uber eats', 'ubereats', 'postmates', 'seamless', 'caviar',
        'restaurant', 'rstaurant', 'restau', 'pizz', 'sushi', 'thai', 'chinese', 'indian',
        'ramen', 'pho', 'bistro', 'grill', 'diner', 'eatery', 'kitchen', 'taqueria',
        'trattoria', 'brasserie', 'cantina', 'noodle', 'wok', 'bbq', 'barbeque',
        'sweetgreen', 'cava', 'just salad', 'noodles & co', 'zaxby', 'culver',
        'el pollo loco', 'del taco', 'qdoba', 'moe southwest', 'baja fresh',
        'bonchon', 'din tai fung', 'benihana'
      ],
      color: '#FF9800'
    },
    coffee: {
      patterns: [
        'starbucks', 'dunkin', 'peet', 'blue bottle', 'philz', 'dutch bros', 'caribou coffee',
        'tim horton', 'coffee bean', 'intelligentsia', 'stumptown', 'counter culture',
        'lavazza', 'illy', 'nespresso', 'keurig', 'coffee', 'cafe', 'espresso', 'boba',
        'tea house', 'teahouse', 'bubble tea', 'kung fu tea', 'gong cha', 'tiger sugar',
        'sharetea', 'tpumps', 'asha tea'
      ],
      color: '#795548'
    },
    transport: {
      patterns: [
        'uber', 'lyft', 'taxi', 'cab ', 'yellow cab', 'limousine', 'limo',
        'mta', 'metro', 'subway', 'bart', 'wmata', 'cta', 'mbta', 'septa', 'trimet',
        'transit', 'bus pass', 'clipper', 'orca card', 'smartrip', 'ventra',
        'amtrak', 'greyhound', 'megabus', 'flixbus', 'bolt bus',
        'bird scooter', 'lime scooter', 'spin scooter', 'citibike', 'divvy', 'bay wheels',
        'parking', 'parkwhiz', 'spothero', 'parkme', 'park mobile', 'parkmobile',
        'tolls', 'ez pass', 'ezpass', 'fastrak', 'sunpass', 'pike pass',
        'enterprise rent', 'hertz', 'avis', 'budget rent', 'national car', 'zipcar', 'turo',
        'car wash', 'jiffy lube', 'midas', 'valvoline', 'meineke', 'pep boys',
        'autozone', 'o\'reilly auto', 'advance auto', 'napa auto'
      ],
      color: '#2196F3'
    },
    gas: {
      patterns: [
        'shell', 'chevron', 'exxon', 'mobil', 'bp ', 'arco', 'texaco', 'citgo',
        'sunoco', 'marathon', 'phillips 66', 'conocophillips', 'valero', 'sinclair',
        'speedway', 'circle k', 'wawa', 'quiktrip', 'qt ', 'racetrac', 'sheetz', 'buc-ee',
        'casey general', 'kum & go', 'kwik trip', 'pilot flying', 'loves travel',
        'ta travel', 'petro', 'fuel', 'gasoline', 'gas station',
        'tesla supercharge', 'electrify america', 'chargepoint', 'ev charge', 'evgo',
        'blink charge'
      ],
      color: '#607D8B'
    },
    housing: {
      patterns: [
        'rent', 'mortgage', 'lease', 'property management', 'landlord', 'hoa ',
        'home depot', 'lowes', 'lowe\'s', 'menards', 'ace hardware',
        'ikea', 'pottery barn', 'crate & barrel', 'crate and barrel', 'west elm',
        'restoration hardware', 'wayfair', 'overstock', 'pier 1', 'bed bath',
        'ethan allen', 'rooms to go', 'ashley furniture', 'la-z-boy',
        'sherwin williams', 'benjamin moore', 'roto-rooter', 'servpro',
        'terminix', 'orkin', 'trugreen', 'lawn', 'plumber', 'electrician',
        'property tax', 'homeowner', 'home insurance'
      ],
      color: '#9C27B0'
    },
    utilities: {
      patterns: [
        'electric', 'power', 'energy', 'pge', 'pg&e', 'con edison', 'coned', 'duke energy',
        'dominion energy', 'southern company', 'entergy', 'xcel energy', 'dte energy',
        'water', 'sewer', 'waste management', 'republic services', 'trash',
        'gas bill', 'natural gas', 'atmos energy', 'piedmont natural',
        'comcast', 'xfinity', 'spectrum', 'at&t', 'att ', 'verizon', 'tmobile', 't-mobile',
        'sprint', 'cricket wireless', 'mint mobile', 'visible', 'google fi',
        'cox comm', 'frontier comm', 'centurylink', 'lumen', 'windstream',
        'internet', 'broadband', 'fiber', 'wifi',
        'phone bill', 'cell phone', 'mobile phone',
        'cable', 'satellite', 'directv', 'dish network'
      ],
      color: '#00BCD4'
    },
    subscriptions: {
      patterns: [
        'netflix', 'hulu', 'disney plus', 'disney+', 'hbo max', 'hbo ', 'max ',
        'amazon prime', 'prime video', 'apple tv', 'peacock', 'paramount+', 'paramount plus',
        'discovery+', 'discovery plus', 'crunchyroll', 'funimation', 'curiosity stream',
        'spotify', 'apple music', 'youtube music', 'youtube premium', 'tidal', 'pandora',
        'audible', 'kindle unlimited', 'scribd',
        'adobe', 'creative cloud', 'microsoft 365', 'office 365', 'google workspace',
        'dropbox', 'icloud', 'google one', 'onedrive',
        'notion', 'evernote', 'todoist', 'grammarly', '1password', 'lastpass', 'bitwarden',
        'nordvpn', 'expressvpn', 'surfshark', 'protonvpn',
        'github', 'gitlab', 'jetbrains', 'figma', 'canva', 'slack',
        'nyt ', 'new york times', 'washington post', 'wall street', 'wsj',
        'medium', 'substack', 'patreon',
        'planet fitness', 'equinox', 'lifetime fitness', 'anytime fitness',
        'peloton', 'classpass', 'strava', 'headspace', 'calm', 'noom',
        'openai', 'chatgpt', 'claude', 'midjourney', 'copilot',
        'membership', 'subscription', 'monthly', 'annual plan', 'recurring'
      ],
      color: '#E91E63'
    },
    entertainment: {
      patterns: [
        'amc theatre', 'regal cinema', 'cinemark', 'fandango', 'movietickets', 'imax',
        'ticketmaster', 'stubhub', 'seatgeek', 'vivid seats', 'axs ',
        'steam', 'playstation', 'xbox', 'nintendo', 'epic games', 'riot games',
        'twitch', 'discord nitro',
        'bowling', 'arcade', 'dave & buster', 'dave and buster', 'topgolf', 'main event',
        'escape room', 'trampoline park', 'laser tag', 'go kart', 'mini golf',
        'concert', 'festival', 'museum', 'zoo', 'aquarium', 'theme park',
        'disneyland', 'disney world', 'universal studios', 'six flags', 'cedar point',
        'golf course', 'country club', 'tennis', 'bowling alley', 'skating rink',
        'spa', 'massage', 'salon', 'nail', 'barber', 'hair cut'
      ],
      color: '#FF5722'
    },
    shopping: {
      patterns: [
        'amazon', 'amzn', 'ebay', 'etsy', 'wish', 'shein', 'temu', 'aliexpress',
        'apple store', 'apple.com', 'best buy', 'micro center',
        'nike', 'adidas', 'under armour', 'foot locker', 'finish line',
        'nordstrom', 'macy', 'bloomingdale', 'saks', 'neiman marcus',
        'gap', 'old navy', 'banana republic', 'j crew', 'j.crew',
        'h&m', 'zara', 'uniqlo', 'forever 21', 'urban outfitters', 'anthropologie',
        'lululemon', 'athleta', 'fabletics', 'alo yoga',
        'tj maxx', 'tjmaxx', 'marshall', 'ross', 'burlington', 'homegoods',
        'bath & body', 'bath and body', 'sephora', 'ulta', 'glossier',
        'dollar tree', 'dollar general', 'five below', 'big lots',
        'costco online', 'sam\'s club', 'bj\'s wholesale',
        'bookstore', 'barnes & noble', 'books-a-million',
        'gamestop', 'staples', 'office depot', 'michaels', 'hobby lobby',
        'joann', 'hobby', 'craft'
      ],
      color: '#3F51B5'
    },
    health: {
      patterns: [
        'pharmacy', 'cvs', 'walgreens', 'rite aid', 'duane reade',
        'doctor', 'physician', 'hospital', 'medical', 'clinic', 'urgent care',
        'dentist', 'dental', 'orthodont', 'optometrist', 'eye doctor',
        'dermatolog', 'chiropract', 'physical therapy', 'therapist',
        'labcorp', 'quest diagnostic', 'kaiser', 'blue cross', 'blue shield',
        'aetna', 'cigna', 'united health', 'humana', 'anthem',
        'health insurance', 'copay', 'deductible',
        'gnc', 'vitamin shoppe', 'vitacost', 'supplement',
        'contacts', 'glasses', 'lenscrafters', 'warby parker',
        'zocdoc', 'teladoc', 'mdlive', 'amwell'
      ],
      color: '#F44336'
    },
    travel: {
      patterns: [
        'airline', 'delta air', 'united air', 'american air', 'southwest air',
        'jetblue', 'spirit air', 'frontier air', 'alaska air', 'hawaiian air',
        'british air', 'lufthansa', 'air france', 'emirates', 'qatar',
        'hotel', 'marriott', 'hilton', 'hyatt', 'ihg', 'best western',
        'holiday inn', 'hampton inn', 'courtyard', 'sheraton', 'westin',
        'airbnb', 'vrbo', 'booking.com', 'expedia', 'hotels.com', 'trivago',
        'kayak', 'hopper', 'google flights', 'skyscanner', 'priceline',
        'tsa', 'global entry', 'clear', 'airport', 'luggage',
        'cruise', 'royal caribbean', 'carnival cruise', 'norwegian cruise',
        'travel', 'trip', 'vacation', 'resort'
      ],
      color: '#009688'
    },
    education: {
      patterns: [
        'tuition', 'university', 'college', 'school', 'student loan', 'fafsa',
        'textbook', 'chegg', 'coursera', 'udemy', 'skillshare', 'masterclass',
        'linkedin learning', 'pluralsight', 'codecademy', 'treehouse',
        'edx', 'khan academy', 'brilliant', 'duolingo',
        'library', 'study', 'tutorial', 'bootcamp', 'workshop'
      ],
      color: '#CDDC39'
    },
    gifts: {
      patterns: [
        'gift card', 'giftcard', 'hallmark', 'greeting card', 'flowers', 'ftd',
        '1-800-flowers', 'proflowers', 'bouqs', 'flower delivery',
        'godiva', 'edible arrangement', 'harry & david', 'hickory farms',
        'donation', 'charity', 'gofundme', 'giving', 'tithe', 'church',
        'venmo', 'zelle', 'cash app', 'paypal', 'money transfer',
        'gift', 'present', 'registry'
      ],
      color: '#FF4081'
    },
    cash: {
      patterns: [
        'atm', 'cash withdraw', 'cash advance', 'cash back', 'cashback',
        'wire transfer', 'ach', 'direct deposit', 'payroll', 'salary',
        'check deposit', 'mobile deposit', 'teller', 'bank fee', 'overdraft',
        'interest', 'dividend', 'refund', 'credit adjustment', 'return',
        'adjustment', 'reversal'
      ],
      color: '#78909C'
    }
  };

  function normalizeMerchant(desc) {
    var s = desc.toLowerCase();
    s = s.replace(/\b(debit|credit|purchase|pos|card|payment|online|transfer|preauth|pending)\b/g, '');
    s = s.replace(/#\d+/g, '');
    s = s.replace(/\b\d{4,}\b/g, '');
    s = s.replace(/\b(ca|ny|tx|fl|il|pa|oh|ga|nc|mi|nj|va|wa|az|ma|tn|in|mo|md|wi|co|mn|sc|al|la|ky|or|ok|ct|ut|ia|nv|ar|ms|ks|nm|ne|id|wv|hi|nh|me|mt|ri|de|sd|nd|ak|dc|vt|wy)\b/g, '');
    s = s.replace(/\b\d{5}(-\d{4})?\b/g, '');
    s = s.replace(/\s+/g, ' ').trim();
    return s;
  }

  function levenshtein(a, b) {
    if (a.length === 0) return b.length;
    if (b.length === 0) return a.length;
    var matrix = [];
    for (var i = 0; i <= b.length; i++) matrix[i] = [i];
    for (var j = 0; j <= a.length; j++) matrix[0][j] = j;
    for (var i2 = 1; i2 <= b.length; i2++) {
      for (var j2 = 1; j2 <= a.length; j2++) {
        var cost = a[j2 - 1] === b[i2 - 1] ? 0 : 1;
        matrix[i2][j2] = Math.min(
          matrix[i2 - 1][j2] + 1,
          matrix[i2][j2 - 1] + 1,
          matrix[i2 - 1][j2 - 1] + cost
        );
      }
    }
    return matrix[b.length][a.length];
  }

  function categorize(description) {
    var norm = normalizeMerchant(description);
    var bestCat = 'uncategorized';
    var bestScore = 0;

    var cats = Object.keys(CATEGORIES);
    for (var c = 0; c < cats.length; c++) {
      var cat = cats[c];
      var patterns = CATEGORIES[cat].patterns;
      for (var p = 0; p < patterns.length; p++) {
        var pattern = patterns[p];
        if (norm.indexOf(pattern) >= 0) {
          var score = pattern.length / norm.length;
          if (score > bestScore || (score === bestScore && pattern.length > (bestCat === 'uncategorized' ? 0 : CATEGORIES[bestCat].patterns[0].length))) {
            bestScore = Math.max(score, 0.5);
            bestCat = cat;
          }
        } else if (pattern.length <= 8) {
          var words = norm.split(' ');
          for (var w = 0; w < words.length; w++) {
            if (words[w].length >= 3 && levenshtein(words[w], pattern) <= 1) {
              var fScore = 0.3;
              if (fScore > bestScore) {
                bestScore = fScore;
                bestCat = cat;
              }
            }
          }
        }
      }
    }
    return bestCat;
  }

  function categorizeAll(transactions) {
    return transactions.map(function (t) {
      var cat = categorize(t.description);
      return Object.assign({}, t, {
        category: cat,
        categoryColor: CATEGORIES[cat] ? CATEGORIES[cat].color : '#9E9E9E'
      });
    });
  }

  function getCategoryColor(cat) {
    return CATEGORIES[cat] ? CATEGORIES[cat].color : '#9E9E9E';
  }

  function getCategoryList() {
    return Object.keys(CATEGORIES);
  }

  var SpendCategorizer = {
    categorize: categorize,
    categorizeAll: categorizeAll,
    normalizeMerchant: normalizeMerchant,
    levenshtein: levenshtein,
    getCategoryColor: getCategoryColor,
    getCategoryList: getCategoryList,
    CATEGORIES: CATEGORIES
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SpendCategorizer;
  else if (typeof window !== 'undefined') window.SpendCategorizer = SpendCategorizer;
})();
