// climate.js - part of Historia (see DESIGN.md for how the files fit together).
//  The farming year of the village's place ("climate" in PLACES, RESTS in
//  settings.js): when to sow, when nothing grows, and why. The calendar
//  itself is the same everywhere (Summer = June to August), so that dated
//  history stays right; this says what a season means here. In the Andes,
//  Summer is the cold season. (Methods of the colony scene.)

Object.assign(ColonyScene.prototype, {
  climate() {
    return this.place.climate || DEFAULT_CLIMATE;
  },

  // What the season means for farming here: 'Spring' is when the growing
  // starts, 'Winter' when nothing grows (see "farming" in PLACES).
  farmSeason() {
    return this.climate().farming[this.calendar.season];
  },

  // The seasons of the calendar that mean this here: ['Spring'] gives
  // ['Autumn'] in the Andes.
  calendarSeasons(farmSeasons) {
    return SEASONS.filter((name, i) => farmSeasons.includes(this.climate().farming[i]));
  },

  // Is this the time when nothing grows (the winter, a dry season)? Some places have none.
  nothingGrows() {
    return this.farmSeason() === 'Winter';
  },

  // ...because of the cold? Then animals find no grass either.
  isFrostSeason() {
    return this.nothingGrows() && this.climate().rest === 'frost';
  },

  // What stops the growing here (an entry of RESTS), or null.
  restInfo() {
    return RESTS[this.climate().rest] || null;
  },

  // How many more days crops grow before that time comes: each new day until
  // then is one day of growth (see growCrops). 0 while nothing grows, and
  // Infinity where it never stops.
  growingDaysLeft() {
    if (this.nothingGrows()) return 0;
    const { farming } = this.climate();
    let days = DAYS_PER_SEASON - this.calendar.day;
    for (let i = 1; i < SEASONS.length; i++) {
      if (farming[(this.calendar.season + i) % SEASONS.length] === 'Winter') return days;
      days += DAYS_PER_SEASON;
    }
    return Infinity;
  },

  // The next season of the calendar in which crops grow.
  nextGrowingSeason() {
    const { farming } = this.climate();
    for (let i = 1; i < SEASONS.length; i++) {
      const s = (this.calendar.season + i) % SEASONS.length;
      if (farming[s] !== 'Winter') return SEASONS[s];
    }
    return SEASONS[this.calendar.season];
  },

  // For the date's tooltip: "Crops grow for 12 more days, until the cold season".
  farmSeasonText() {
    const name = this.climate().restName;
    if (this.nothingGrows()) {
      return name.charAt(0).toUpperCase() + name.slice(1) + ': nothing grows until ' + this.nextGrowingSeason();
    }
    const days = this.growingDaysLeft();
    return days === Infinity ? 'Crops grow all year here'
      : 'Crops grow for ' + days + (days === 1 ? ' more day' : ' more days') + ', until ' + name;
  },

  // The village's first year: 40 days from the day it was founded (which is
  // the first day of the farming year here, see "start" in PLACES).
  isFirstYear() {
    const founded = dateNumber({ year: this.chronicleStats.foundedYear, season: this.climate().start, day: 1 });
    return this.todayNumber() < founded + DAYS_PER_YEAR;
  },
});
