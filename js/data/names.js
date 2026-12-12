// data/names.js - part of Historia (see DESIGN.md for how the files fit together).
//  Village names (the start screen's suggestion) and surnames (family names),
//  per place and era. Added to PLACES[place].eras[era] as villageNames and
//  surnames, so eraData() gives them like the first names.
//  Where no family names are recorded (prehistory, before contact) they are
//  made up, as clan or lineage names ("of the Oak").
//  surnameFirst (a place): the surname is written first ("Wang Ming").

const PLACE_NAMES = {
  europe: {
    prehistory: {
      villageNames: ['Oak Ford', 'Stone Hill', 'Deer Spring', 'Long Barrow', 'River Bend', 'Elm Hollow', 'Flint Ridge', 'Salt Marsh'],
      surnames: ['of the Oak', 'of the Hill', 'of the Deer', 'of the River', 'of the Stone', 'of the Elk', 'of the Ash', 'of the Spring'],
    },
    classical: {
      villageNames: ['Condate', 'Noviomagus', 'Vindobriga', 'Autricum', 'Eburomagus', 'Cassinomagus', 'Briva', 'Vicus Albus'],
      // Cognomina that are the same for women and men.
      surnames: ['Felix', 'Vindex', 'Audax', 'Simplex', 'Fortis', 'Sollemnis', 'Vitalis', 'Martialis'],
    },
    medieval: {
      villageNames: ['Saint-Martin', 'Beaumont', 'Villeneuve', 'Fontaine', 'Montigny', 'Saint-Rémy', 'Bois-le-Roi', 'Chantemerle'],
      surnames: ['Lefèvre', 'Dubois', 'Moreau', 'Girard', 'Fournier', 'Martin', 'Leroux', 'Bonnet'],
    },
    earlyModern: {
      villageNames: ['Saint-Aubin', 'Belleville', 'Champigny', 'Rochefort', 'Vaux', 'Neuville', 'Saint-Germain', 'Montreuil'],
      surnames: ['Lambert', 'Rousseau', 'Mercier', 'Blanchard', 'Garnier', 'Chevalier', 'Perrin', 'Gauthier'],
    },
    modern: {
      villageNames: ['Saint-Julien', 'Sainte-Croix', 'Maisonneuve', 'Valmont', 'Les Ormes', 'Belval', 'Montcel', 'Fontenay'],
      surnames: ['Bernard', 'Petit', 'Durand', 'Laurent', 'Simon', 'Michel', 'Lefebvre', 'Roux'],
    },
  },
  asia: {
    surnameFirst: true,
    prehistory: {
      villageNames: ['Millet Bank', 'Yellow Bend', 'Loess Terrace', 'Crane Marsh', 'Red Pottery Hill', 'Willow Ford', 'Jade Spring', 'Ox Valley'],
      surnames: ['Ji', 'Jiang', 'Si', 'Ying', 'Yun', 'Gui', 'Feng', 'Yao'],   // the old clan names
    },
    classical: {
      villageNames: ['Dongli', 'Xiting', 'Nanxiang', 'Beiqiu', 'Shangcun', 'Pingyi', 'Taoli', 'Anli'],
      surnames: ['Liu', 'Wang', 'Zhang', 'Li', 'Chen', 'Zhao', 'Yang', 'Zhou'],
    },
    medieval: {
      villageNames: ['Zhaojiacun', 'Liujiazhuang', 'Shuangmiao', 'Huangtupo', 'Xinzhuang', 'Yangliuqing', 'Gaocun', 'Dazhai'],
      surnames: ['Wang', 'Li', 'Zhang', 'Liu', 'Chen', 'Ma', 'Guo', 'Sun'],
    },
    earlyModern: {
      villageNames: ['Wangjiazhuang', 'Shilipu', 'Hejiacun', 'Qiaotou', 'Xiaozhuang', 'Baimasi', 'Dongguan', 'Liulin'],
      surnames: ['Zhang', 'Wang', 'Li', 'Zhao', 'Huang', 'Zhou', 'Wu', 'Xu'],
    },
    modern: {
      villageNames: ['Lijiazhuang', 'Shuangqiao', 'Hongshan', 'Zhangcun', 'Xiaohe', 'Dongba', 'Taipingzhen', 'Sanlihe'],
      surnames: ['Li', 'Wang', 'Zhang', 'Liu', 'Chen', 'Yang', 'He', 'Gao'],
    },
  },
  africa: {
    prehistory: {
      villageNames: ['Baobab Well', 'Red Dune', 'Hippo Pool', 'Millet Plain', 'Lion Rock', 'Cattle Ford', 'Termite Hill', 'Lake Edge'],
      surnames: ['of the Baobab', 'of the Lion', 'of the Cattle', 'of the River', 'of the Crocodile', 'of the Millet', 'of the Hawk', 'of the Well'],
    },
    classical: {
      villageNames: ['Dia', 'Hambarketolo', 'Kaniana', 'Tongomayel', 'Dioboro', 'Natamatao', 'Kéra', 'Sanouna'],
      surnames: ['Cissé', 'Touré', 'Dao', 'Kanté', 'Sylla', 'Diarra', 'Tounkara', 'Kamara'],
    },
    medieval: {
      villageNames: ['Niani', 'Kangaba', 'Dakadjalan', 'Kirina', 'Sibi', 'Kéla', 'Narena', 'Ségou-Koro'],
      surnames: ['Keïta', 'Traoré', 'Konaté', 'Kouyaté', 'Camara', 'Diabaté', 'Coulibaly', 'Doumbia'],
    },
    earlyModern: {
      villageNames: ['Tendirma', 'Kukiya', 'Bamba', 'Hombori', 'Dirè', 'Koïra', 'Gourma', 'Sareyamou'],
      surnames: ['Maïga', 'Touré', 'Cissé', 'Haïdara', 'Sidibé', 'Diallo', 'Bâ', 'Kounta'],
    },
    modern: {
      villageNames: ['Gwandu', 'Dutsi', 'Kware', 'Yabo', 'Shinkafi', 'Gidan Bawa', 'Dange', 'Rabah'],
      surnames: ['Bello', 'Abubakar', 'Danjuma', 'Garba', 'Sani', 'Lawal', 'Musa', 'Idris'],
    },
  },
  northAmerica: {
    prehistory: {
      villageNames: ['Cedar Creek', 'Bear Ford', 'Turtle Hill', 'Fish Weir', 'Elk Meadow', 'Birch Spring', 'Owl Hollow', 'Beaver Pond'],
      surnames: ['of the Turtle', 'of the Bear', 'of the Wolf', 'of the Deer', 'of the Heron', 'of the Hawk', 'of the Beaver', 'of the Snipe'],
    },
    classical: {
      villageNames: ['Mound Creek', 'Great Circle', 'Serpent Ridge', 'Mica Bend', 'Copper Ford', 'Twin Mounds', 'Flint Ridge', 'Eagle Bluff'],
      surnames: ['of the Turtle', 'of the Bear', 'of the Wolf', 'of the Deer', 'of the Heron', 'of the Hawk', 'of the Beaver', 'of the Snipe'],
    },
    medieval: {
      villageNames: ['Sun Mound', 'Corn Plaza', 'Four Fires', 'Red Bluff', 'Long Palisade', 'Falcon Town', 'River Mound', 'Great Plaza'],
      surnames: ['of the Turtle', 'of the Bear', 'of the Wolf', 'of the Deer', 'of the Heron', 'of the Hawk', 'of the Beaver', 'of the Snipe'],
    },
    earlyModern: {
      villageNames: ['Turtle Town', 'Three Sisters', 'Longhouse Ridge', 'Stony Creek', 'Wolf Village', 'Maple Grove', 'Elk Ford', 'Pine Hill'],
      surnames: ['of the Turtle', 'of the Bear', 'of the Wolf', 'of the Deer', 'of the Heron', 'of the Hawk', 'of the Beaver', 'of the Snipe'],
    },
    modern: {
      villageNames: ['Millbrook', 'Fairview', 'Springfield', 'Oak Ridge', 'Clearwater', 'New Hope', 'Greenville', 'Cedar Falls'],
      surnames: ['Smith', 'Johnson', 'Brown', 'Miller', 'Davis', 'Wilson', 'Clark', 'Taylor'],
    },
  },
  southAmerica: {
    prehistory: {
      villageNames: ['Condor Rock', 'Llama Pass', 'Terrace Spring', 'Puma Ridge', 'Cloud Valley', 'Stone Steps', 'Maize Field', 'Lake Shore'],
      surnames: ['of the Condor', 'of the Puma', 'of the Llama', 'of the Spring', 'of the Mountain', 'of the Falcon', 'of the Maize', 'of the Lake'],
    },
    classical: {
      villageNames: ['Pampa Grande', 'Wari Pata', 'Huaca Blanca', 'Cerro Azul', 'Pukara', 'Quilla Marka', 'Raqchi', 'Kuntur Wasi'],
      surnames: ['Mamani', 'Quispe', 'Huaman', 'Condori', 'Chambi', 'Apaza', 'Huanca', 'Yupanqui'],
    },
    medieval: {
      villageNames: ['Pukara', 'Wari Marka', 'Ollantay', 'Pisac', 'Chinchero', 'Raqchi', 'Huaro', 'Maras'],
      surnames: ['Mamani', 'Quispe', 'Huaman', 'Condori', 'Chambi', 'Apaza', 'Huanca', 'Yupanqui'],
    },
    earlyModern: {
      villageNames: ['San Pedro', 'Santa Ana', 'San Juan de Huaro', 'Santiago', 'Santa Cruz', 'San Sebastián', 'La Concepción', 'San Jerónimo'],
      surnames: ['Quispe', 'Mamani', 'Huamán', 'Condori', 'Pérez', 'García', 'Sánchez', 'Gutiérrez'],
    },
    modern: {
      villageNames: ['San Martín', 'La Libertad', 'Santa Rosa', 'Nueva Esperanza', 'San José', 'La Unión', 'Buenavista', 'El Carmen'],
      surnames: ['Rodríguez', 'Flores', 'Quispe', 'Torres', 'Ramírez', 'Vargas', 'Mamani', 'Mendoza'],
    },
  },
  oceania: {
    prehistory: {
      villageNames: ['Taro Hollow', 'Highland Garden', 'Pig Ridge', 'Cassowary Creek', 'Misty Valley', 'Pandanus Grove', 'Ginger Hill', 'Stone Axe Ford'],
      surnames: ['of the Taro', 'of the Pig', 'of the Cassowary', 'of the Garden', 'of the Mist', 'of the Pandanus', 'of the Ridge', 'of the Stream'],
    },
    classical: {
      villageNames: ['Reef Point', 'Canoe Beach', 'Lagoon Side', 'Coral Cove', 'Outrigger Bay', 'Shell Mound', 'Palm Point', 'Sand Spit'],
      surnames: ['of the Shark', 'of the Turtle', 'of the Canoe', 'of the Reef', 'of the Lagoon', 'of the Frigatebird', 'of the Coconut', 'of the Tide'],
    },
    medieval: {
      villageNames: ['Te Awa', 'Motu Nui', 'Hale Moana', 'Vailima', 'Matavai', 'Te Puna', 'Fale Lahi', 'Tahua'],
      surnames: ['of the Shark', 'of the Turtle', 'of the Canoe', 'of the Reef', 'of the Lagoon', 'of the Frigatebird', 'of the Coconut', 'of the Tide'],
    },
    earlyModern: {
      villageNames: ['Motu Iti', 'Te Kainga', 'Vaitele', 'Hanalei', 'Fale Ula', 'Mataiea', 'Rangi Iti', 'Te Ara'],
      surnames: ['of the Shark', 'of the Turtle', 'of the Canoe', 'of the Reef', 'of the Lagoon', 'of the Frigatebird', 'of the Coconut', 'of the Tide'],
    },
    modern: {
      villageNames: ['Port Hope', 'Bendigo Creek', 'Gully Flat', 'Kangaroo Point', 'Wattle Grove', 'New Plymouth', 'Gold Hill', 'Stony Creek'],
      surnames: ['Murphy', 'Smith', 'Kelly', 'Brown', 'Wilson', 'Ryan', 'Taylor', 'Walsh'],
    },
  },
};

// Put them into PLACES, so eraData(place, era) has villageNames and surnames.
for (const [place, eras] of Object.entries(PLACE_NAMES)) {
  if (!PLACES[place]) continue;
  if (eras.surnameFirst) PLACES[place].surnameFirst = true;
  for (const [key, lists] of Object.entries(eras)) {
    if (key !== 'surnameFirst' && PLACES[place].eras[key]) {
      Object.assign(PLACES[place].eras[key], lists);
    }
  }
}

// A villager's full name: the first name alone if there's no surname,
// otherwise "first surname", or "surname first" where the place writes it so.
function fullName(first, surname, place) {
  if (!surname) return first;
  return PLACES[place] && PLACES[place].surnameFirst ? surname + ' ' + first : first + ' ' + surname;
}

// A random village name that fits the place and era (the start screen's
// suggestion, and old saves).
function randomVillageName(place, era) {
  const list = eraData(place, era).villageNames || [];
  return list.length > 0 ? list[Math.floor(Math.random() * list.length)] : 'The village';
}
