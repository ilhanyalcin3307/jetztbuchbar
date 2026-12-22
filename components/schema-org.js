(function () {
  'use strict';

  var SITE_URL = 'https://www.jetztbuchbar.de';

  function isPresent(value) {
    return value !== undefined && value !== null && value !== '';
  }

  function clean(value) {
    if (Array.isArray(value)) {
      return value.map(clean).filter(isPresent);
    }
    if (value && typeof value === 'object') {
      var result = {};
      Object.keys(value).forEach(function (key) {
        var next = clean(value[key]);
        if (isPresent(next) && (!Array.isArray(next) || next.length) && !(typeof next === 'object' && !Array.isArray(next) && !Object.keys(next).length)) {
          result[key] = next;
        }
      });
      return result;
    }
    return isPresent(value) ? value : null;
  }

  function appendJsonLd(id, data) {
    var existing = id ? document.getElementById(id) : null;
    var el = existing || document.createElement('script');
    el.type = 'application/ld+json';
    if (id) el.id = id;
    el.textContent = JSON.stringify(clean(data));
    if (!existing) document.head.appendChild(el);
    return el;
  }

  var COUNTRY_CODES = {
    'TR': 'TR', 'TUR': 'TR', 'TÜRKEI': 'TR', 'TURKEI': 'TR', 'TURKEY': 'TR', 'TÜRKİYE': 'TR', 'TÜRKIYE': 'TR', 'TURKIYE': 'TR',
    'GR': 'GR', 'GRC': 'GR', 'GRIECHENLAND': 'GR', 'GREECE': 'GR',
    'ES': 'ES', 'ESP': 'ES', 'SPANIEN': 'ES', 'SPAIN': 'ES',
    'EG': 'EG', 'EGY': 'EG', 'ÄGYPTEN': 'EG', 'AGYPTEN': 'EG', 'EGYPT': 'EG',
    'IT': 'IT', 'ITA': 'IT', 'ITALIEN': 'IT', 'ITALY': 'IT',
    'HR': 'HR', 'HRV': 'HR', 'KROATIEN': 'HR', 'CROATIA': 'HR',
    'PT': 'PT', 'PRT': 'PT', 'PORTUGAL': 'PT',
    'AE': 'AE', 'ARE': 'AE', 'VEREINIGTE ARABISCHE EMIRATE': 'AE', 'UNITED ARAB EMIRATES': 'AE', 'VAE': 'AE', 'DUBAI': 'AE',
    'MT': 'MT', 'MLT': 'MT', 'MALTA': 'MT',
    'CY': 'CY', 'CYP': 'CY', 'ZYPERN': 'CY', 'CYPRUS': 'CY',
    'MA': 'MA', 'MAR': 'MA', 'MAROKKO': 'MA', 'MOROCCO': 'MA',
    'TN': 'TN', 'TUN': 'TN', 'TUNESIEN': 'TN', 'TUNISIA': 'TN',
    'BG': 'BG', 'BGR': 'BG', 'BULGARIEN': 'BG', 'BULGARIA': 'BG',
    'CV': 'CV', 'CPV': 'CV', 'KAP VERDE': 'CV', 'CAPE VERDE': 'CV',
    'JO': 'JO', 'JOR': 'JO', 'JORDANIEN': 'JO', 'JORDAN': 'JO',
    'MV': 'MV', 'MDV': 'MV', 'MALEDIVEN': 'MV', 'MALDIVES': 'MV',
    'FR': 'FR', 'FRA': 'FR', 'FRANKREICH': 'FR', 'FRANCE': 'FR',
    'DE': 'DE', 'DEU': 'DE', 'DEUTSCHLAND': 'DE', 'GERMANY': 'DE'
  };

  function countryCode(country) {
    var key = String(country || '').trim().toUpperCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    return COUNTRY_CODES[key] || COUNTRY_CODES[String(country || '').trim().toUpperCase()] || null;
  }

  function organization() {
    return {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': SITE_URL + '/#organization',
      name: 'JetztBuchbar.de',
      legalName: 'Kosko GmbH',
      url: SITE_URL + '/',
      logo: SITE_URL + '/images/logo.png',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Operngasse 34',
        postalCode: '1040',
        addressLocality: 'Wien',
        addressCountry: 'AT'
      },
      email: 'sales@jetztbuchbar.de',
      telephone: '+43 699 1905 0017',
      sameAs: ['https://www.instagram.com/jbscore.jetztbuchbar/', 'https://www.linkedin.com/company/jetztbuchbar-de']
    };
  }

  function hotel(hotel, options) {
    options = options || {};
    var name = String(hotel.name || options.name || '').trim();
    if (!name) return null;

    var canonical = String(options.url || hotel.url || '').trim();
    var description = '';
    if (Array.isArray(hotel.description)) {
      description = hotel.description.map(function (section) {
        return [section.title, section.text].filter(Boolean).join(': ');
      }).filter(Boolean).join(' ');
    } else {
      description = String(hotel.description || options.description || '').trim();
    }

    var schema = {
      '@context': 'https://schema.org',
      '@type': (hotel.facilities && hotel.facilities.concept && /resort/i.test(hotel.facilities.concept)) ? 'Resort' : 'Hotel',
      '@id': canonical ? canonical + '#hotel' : undefined,
      name: name,
      url: canonical
    };

    if (description) schema.description = description;

    var image = String(hotel.image || (Array.isArray(hotel.images) ? hotel.images[0] : '') || '').trim();
    if (/^https?:\/\//i.test(image)) schema.image = image;

    var addressLocality = String(hotel.city || '').trim();
    var addressCountryName = String(hotel.country || '').trim();
    var addressCode = countryCode(addressCountryName);
    var postalCode = String(hotel.postalCode || '').trim();
    var streetAddress = String(hotel.streetAddress || '').trim();
    if (addressLocality || addressCountryName || postalCode || streetAddress) {
      var postalAddress = { '@type': 'PostalAddress' };
      if (addressLocality) postalAddress.addressLocality = addressLocality;
      if (addressCode) postalAddress.addressCountry = addressCode;
      else if (addressCountryName) postalAddress.addressCountry = addressCountryName;
      if (postalCode) postalAddress.postalCode = postalCode;
      if (streetAddress) postalAddress.streetAddress = streetAddress;
      schema.address = postalAddress;
    }

    var latitude = Number(hotel.lat);
    var longitude = Number(hotel.lng);
    if (Number.isFinite(latitude) && Number.isFinite(longitude)
      && !(latitude === 0 && longitude === 0)
      && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180) {
      schema.geo = {
        '@type': 'GeoCoordinates',
        latitude: latitude,
        longitude: longitude
      };
    }

    var stars = Number(hotel.stars);
    if (Number.isFinite(stars) && stars >= 1 && stars <= 5) {
      schema.starRating = {
        '@type': 'Rating',
        ratingValue: stars,
        bestRating: 5
      };
    }

    var amenityLabels = {
      pool: 'Swimming pool', spa: 'Spa', beach: 'Beach', aquapark: 'Water park',
      fitness: 'Fitness center', restaurant: 'Restaurant', bar: 'Bar',
      kidsclub: 'Kids club', wifi: 'WiFi', parking: 'Parking'
    };
    var amenityFeature = [];
    if (hotel.facilities) {
      Object.keys(amenityLabels).forEach(function (key) {
        if (hotel.facilities[key]) {
          amenityFeature.push({
            '@type': 'LocationFeatureSpecification',
            name: amenityLabels[key],
            value: true
          });
        }
      });
    }
    if (Array.isArray(hotel.roomAmenities)) {
      hotel.roomAmenities.forEach(function (amenity) {
        if (amenity && amenity.label) {
          amenityFeature.push({
            '@type': 'LocationFeatureSpecification',
            name: amenity.label,
            value: true
          });
        }
      });
    }
    if (amenityFeature.length) schema.amenityFeature = amenityFeature;

    var rating = Number(hotel.googleRating);
    var reviewCount = Number(hotel.googleReviews);
    if (rating >= 1 && rating <= 5 && reviewCount > 0) {
      schema.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: rating,
        bestRating: 5,
        ratingCount: Math.round(reviewCount)
      };
    }

    var sameAs = Array.isArray(hotel.sameAs) ? hotel.sameAs.slice() : [];
    if (hotel.website) sameAs.push(hotel.website);
    sameAs = sameAs.filter(function (url) {
      return /^https?:\/\//i.test(String(url || '').trim());
    });
    sameAs = sameAs.filter(function (url, index, values) {
      return values.indexOf(url) === index;
    });
    if (sameAs.length) schema.sameAs = sameAs;

    return appendJsonLd(options.id || 'schema-hotel', schema);
  }

  function itemList(name, items, id) {
    var listItems = [];
    (items || []).forEach(function (item, index) {
      if (!item || !item.name) return;
      listItems.push({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: item.url
      });
    });
    if (!listItems.length) return null;
    return appendJsonLd(id || 'schema-item-list', {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: name,
      numberOfItems: listItems.length,
      itemListElement: listItems
    });
  }

  function faqFromDom(root) {
    root = root || document;
    var entities = [];
    root.querySelectorAll('.faq-item').forEach(function (item) {
      var question = item.querySelector('.faq-q');
      var answer = item.querySelector('.faq-a');
      if (!question || !answer) return;
      var q = (question.textContent || '').replace(/^\?\s*/, '').trim();
      var a = (answer.textContent || '').trim();
      if (q && a) {
        entities.push({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a }
        });
      }
    });

    if (!entities.length) return null;
    return appendJsonLd('schema-faq', {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: entities
    });
  }

  function initListAndFaq() {
    appendJsonLd('schema-organization', organization());
    faqFromDom(document);

    var listRoots = Array.prototype.slice.call(document.querySelectorAll('[data-schema-itemlist]'));
    if (!listRoots.length) {
      var firstGrid = document.querySelector('.story-grid, .rb-grid');
      if (firstGrid) listRoots = [firstGrid.closest('section') || firstGrid];
    }

    listRoots.forEach(function (listRoot, rootIndex) {
      var name = listRoot.getAttribute('data-schema-itemlist') || document.title;
      if (!listRoot.getAttribute('data-schema-itemlist')) {
        var headingEl = listRoot.querySelector('h1, h2');
        if (headingEl) name = (headingEl.textContent || '').trim() || name;
      }

      var grid = listRoot.querySelector('.story-grid, .rb-grid') || listRoot;
      var items = [];
      grid.querySelectorAll('a[href]').forEach(function (link) {
        var nameEl = link.querySelector('.story-name, h3, h2, .rb-dest-name, .card-title');
        var itemName = nameEl ? (nameEl.textContent || '').trim() : (link.getAttribute('aria-label') || link.textContent || '').trim();
        if (!itemName) return;
        var url = new URL(link.getAttribute('href'), location.origin).href;
        items.push({ name: itemName, url: url });
      });
      itemList(name, items, 'schema-item-list-' + (rootIndex + 1));
    });
  }

  window.JBSchema = {
    appendJsonLd: appendJsonLd,
    organization: organization,
    hotel: hotel,
    itemList: itemList,
    faqFromDom: faqFromDom,
    clean: clean
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initListAndFaq);
  } else {
    initListAndFaq();
  }
})();
