import { WorkingLanguage } from '../types/wastewise';

export interface TranslationDictionary {
  brandName: string;
  tagline: string;
  nav: {
    home: string;
    prepare: string;
    cooking: string;
    voice: string;
    reports: string;
  };
  common: {
    save: string;
    cancel: string;
    confirm: string;
    delete: string;
    edit: string;
    add: string;
    search: string;
    close: string;
    loading: string;
    savedSuccess: string;
    deletedSuccess: string;
    updatedSuccess: string;
    comingSoon: string;
    comingSoonMessage: string;
    switchToWorkingLang: string;
    notEnoughData: string;
    demoBanner: string;
    tryDemoData: string;
    clearDemoData: string;
    switchToReal: string;
    switchToDemo: string;
    realModeLabel: string;
    demoModeLabel: string;
    confirmActionTitle: string;
    yesProceed: string;
    noGoBack: string;
    managerEstimateNotice: string;
    translationNotConfigured: string;
    translateDynamic: string;
    translating: string;
  };
  units: Record<string, string>;
  mealPeriods: Record<string, string>;
  regions: Record<string, string>;
  events: {
    normal: string;
    exam: string;
    holiday: string;
    rain: string;
    festival: string;
    custom: string;
  };
  confidence: {
    low: string;
    medium: string;
    high: string;
  };
  home: {
    welcome: string;
    subtitle: string;
    todayOverview: string;
    planned: string;
    prepared: string;
    consumed: string;
    leftover: string;
    discarded: string;
    nextMealForecast: string;
    impactMetricTitle: string;
    impactBaselinePrefix: string;
    impactNeed7Days: string;
    quickActions: string;
    planTomorrow: string;
    openCooking: string;
    recordWaste: string;
    recentActivity: string;
    noRecentActivity: string;
    aboutTitle: string;
    aboutProblemTitle: string;
    aboutProblemBody: string;
    aboutSolutionTitle: string;
    aboutSolutionBody: string;
    aboutInnovationTitle: string;
    aboutInnovationBody: string;
    wasteLoopSteps: [string, string, string, string, string, string];
  };
  prepare: {
    title: string;
    subtitle: string;
    planDetails: string;
    date: string;
    mealPeriod: string;
    eventFactor: string;
    factorMultiplier: string;
    foodSelectorTitle: string;
    searchFoodsPlaceholder: string;
    allRegions: string;
    manageFoods: string;
    addCustomFood: string;
    foodName: string;
    region: string;
    defaultUnit: string;
    costPerUnitOptional: string;
    addToPlan: string;
    plannedDishes: string;
    noDishesPlanned: string;
    manualQuantity: string;
    aiSuggested: string;
    useSuggestion: string;
    actualPreparedLabel: string;
    saveMealPlan: string;
    savedPlansTitle: string;
    noSavedPlans: string;
    recordProductionTitle: string;
    recordWasteButton: string;
    ingredientPreview: string;
    batchesNeeded: string;
    coldStartLabel: string;
    forecastBasisPrefix: string;
    added: string;
    customTag: string;
  };
  cooking: {
    title: string;
    subtitle: string;
    searchRecipes: string;
    createRecipe: string;
    suggestWithAI: string;
    desiredServings: string;
    equipmentCapacity: string;
    standardServings: string;
    prepTime: string;
    cookTime: string;
    minutes: string;
    equipment: string;
    batchesTitle: string;
    batchFormulaNote: string;
    verifiedBadge: string;
    suggestedBadge: string;
    ingredientsTitle: string;
    rawWeight: string;
    cookedWeight: string;
    stepsTitle: string;
    readAloudTitle: string;
    readIngredients: string;
    readSteps: string;
    readAll: string;
    play: string;
    pause: string;
    resume: string;
    restart: string;
    repeatStep: string;
    prevStep: string;
    nextStep: string;
    stop: string;
    speed: string;
    noRecipeSelected: string;
    stepLabel: string;
  };
  voice: {
    title: string;
    subtitle: string;
    tapToSpeak: string;
    stateReady: string;
    stateListening: string;
    stateProcessing: string;
    stateSpeaking: string;
    tapToInterrupt: string;
    capabilityTitle: string;
    voiceAvailable: string;
    voiceUnavailable: string;
    micUnavailableFallback: string;
    typedCommandLabel: string;
    typedPlaceholder: string;
    sendCommand: string;
    recognizedText: string;
    editTranscript: string;
    sampleCommandsTitle: string;
    samples: string[];
    parsedSummaryTitle: string;
    followUpNeeded: string;
    executeConfirmed: string;
    voiceNotSupportedAlert: string;
  };
  reports: {
    title: string;
    subtitle: string;
    daily: string;
    weekly: string;
    monthly: string;
    custom: string;
    startDate: string;
    endDate: string;
    wasteRate: string;
    vsPreviousPeriod: string;
    noPreviousData: string;
    potentialReduction: string;
    potentialReductionNote: string;
    moneyLost: string;
    moneyLostNote: string;
    noCostsEntered: string;
    mostWastedItems: string;
    dailyTrendChart: string;
    forecastAccuracyChart: string;
    forecastAccuracyNote: string;
    noForecastPairs: string;
    recordsLedger: string;
    addRecord: string;
    exportCsv: string;
    noRecordsInRange: string;
    leftoverFormulaNote: string;
    validationErrorDiscarded: string;
    validationErrorConsumed: string;
    actions: string;
    unit: string;
    unitsGeneric: string;
    predictedLabel: string;
    actualConsumedLabel: string;
  };
}

export const TRANSLATIONS: Record<WorkingLanguage, TranslationDictionary> = {
  en: {
    brandName: 'WasteWise AI',
    tagline: 'Predict Smart. Prepare Right. Waste Less.',
    nav: {
      home: 'Home',
      prepare: 'Prepare Food',
      cooking: 'Cooking Assistant',
      voice: 'Voice Assistant',
      reports: 'Waste Reports',
    },
    common: {
      save: 'Save',
      cancel: 'Cancel',
      confirm: 'Confirm',
      delete: 'Delete',
      edit: 'Edit',
      add: 'Add',
      search: 'Search',
      close: 'Close',
      loading: 'Loading...',
      savedSuccess: 'Saved to kitchen records.',
      deletedSuccess: 'Record deleted.',
      updatedSuccess: 'Record updated.',
      comingSoon: 'Coming Soon',
      comingSoonMessage:
        'Full support for this language is coming soon. Please choose English, Tamil, or Hindi to continue now.',
      switchToWorkingLang: 'Choose an active language:',
      notEnoughData: 'Not enough data yet',
      demoBanner: 'Demo data: not real results',
      tryDemoData: 'Try demo data',
      clearDemoData: 'Clear demo data',
      switchToReal: 'View real kitchen data',
      switchToDemo: 'View demo sandbox',
      realModeLabel: 'Real Kitchen Records',
      demoModeLabel: 'Demo Sandbox Mode',
      confirmActionTitle: 'Please confirm this action',
      yesProceed: 'Confirm & Save',
      noGoBack: 'Cancel',
      managerEstimateNotice: 'Manager estimate, no history yet',
      translationNotConfigured: 'Translation service not configured',
      translateDynamic: 'Translate content',
      translating: 'Translating...',
    },
    units: {
      customers: 'customers',
      plates: 'plates',
      servings: 'servings',
      kilograms: 'kilograms',
      grams: 'grams',
      litres: 'litres',
      millilitres: 'millilitres',
      pieces: 'pieces',
    },
    mealPeriods: {
      breakfast: 'Breakfast',
      lunch: 'Lunch',
      dinner: 'Dinner',
      snacks: 'Snacks',
    },
    regions: {
      'Tamil Nadu': 'Tamil Nadu',
      Kerala: 'Kerala',
      Karnataka: 'Karnataka',
      'Andhra Pradesh': 'Andhra Pradesh',
      Telangana: 'Telangana',
      Maharashtra: 'Maharashtra',
      Gujarat: 'Gujarat',
      Rajasthan: 'Rajasthan',
      Punjab: 'Punjab',
      'West Bengal': 'West Bengal',
      'Uttar Pradesh': 'Uttar Pradesh',
      'Other Regions': 'Other Regions',
    },
    events: {
      normal: 'Normal Day (1.0x)',
      exam: 'Exam Day (1.15x)',
      holiday: 'Holiday (0.75x)',
      rain: 'Rainy Day (0.85x)',
      festival: 'Festival / Event (1.25x)',
      custom: 'Custom Factor',
    },
    confidence: {
      low: 'Low Confidence',
      medium: 'Medium Confidence',
      high: 'High Confidence',
    },
    home: {
      welcome: 'Kitchen Command Center',
      subtitle:
        'Every kitchen cooks from guesswork. WasteWise learns from what was actually eaten and tells you what to cook tomorrow, by voice, in your language.',
      todayOverview: "Today's Kitchen Overview",
      planned: 'Planned',
      prepared: 'Prepared',
      consumed: 'Consumed',
      leftover: 'Leftover (not waste)',
      discarded: 'Discarded Waste',
      nextMealForecast: 'Next Meal Forecast',
      impactMetricTitle: 'Waste Impact',
      impactBaselinePrefix: 'Waste vs. your first-week baseline',
      impactNeed7Days: 'Not enough data yet (need at least 7 days of real records)',
      quickActions: 'Quick Actions',
      planTomorrow: 'Plan Meal & Forecast',
      openCooking: 'Scale Recipe & Cook',
      recordWaste: 'Log Waste Loop',
      recentActivity: 'Recent Kitchen Activity',
      noRecentActivity:
        'No kitchen records saved yet. Plan a meal, record production, or load the 4-week Demo Sandbox to explore.',
      aboutTitle: 'Why WasteWise AI',
      aboutProblemTitle: 'The Problem',
      aboutProblemBody:
        'Around one-third of all food produced worldwide is lost or wasted (FAO). Commercial and institutional kitchens often over-prepare from rough guesswork.',
      aboutSolutionTitle: 'The Waste Loop',
      aboutSolutionBody:
        'Plan → Prepare → Serve → Record consumed, leftover & discarded → Learn → Forecast tomorrow with full transparency.',
      aboutInnovationTitle: 'Built for Honest Kitchens',
      aboutInnovationBody:
        'Weighted weekday consumption forecasts, multilingual voice control in English, Tamil & Hindi, and strict separation of estimates from real data.',
      wasteLoopSteps: [
        '1. Plan',
        '2. Prepare',
        '3. Serve',
        '4. Record',
        '5. Learn',
        '6. Forecast',
      ],
    },
    prepare: {
      title: 'Prepare Food & Meal Planner',
      subtitle:
        'Plan any headcount from 50 to 10,000+, inspect transparent forecasts alongside manual quantities, and log Waste Loop outcomes.',
      planDetails: 'Meal Plan Setup',
      date: 'Target Date',
      mealPeriod: 'Meal Period',
      eventFactor: 'Event Factor (E)',
      factorMultiplier: 'Multiplier',
      foodSelectorTitle: 'Regional Dish Selector',
      searchFoodsPlaceholder: 'Search dishes (e.g., Idli, Biryani, Chapati)...',
      allRegions: 'All Regions',
      manageFoods: 'Add / Manage Foods',
      addCustomFood: 'Add New Food Item',
      foodName: 'Food Name',
      region: 'Region',
      defaultUnit: 'Default Unit',
      costPerUnitOptional: 'Cost per Unit (₹, optional)',
      addToPlan: 'Add to Meal',
      plannedDishes: 'Dishes in This Meal Plan',
      noDishesPlanned:
        'Select dishes from the regional catalog to build your meal plan and view forecast suggestions.',
      manualQuantity: 'Manual Quantity (Your Decision)',
      aiSuggested: 'AI Forecast Suggestion',
      useSuggestion: 'Copy to Manual',
      actualPreparedLabel: 'Actual Prepared',
      saveMealPlan: 'Save Meal Plan',
      savedPlansTitle: 'Saved Meal Plans & Waste Loop Logging',
      noSavedPlans: 'No saved meal plans yet.',
      recordProductionTitle: 'Record Served, Leftover & Discarded',
      recordWasteButton: 'Log Production & Waste',
      ingredientPreview: 'Scaled Ingredients Preview',
      batchesNeeded: 'Batches needed',
      coldStartLabel: 'Manager estimate, no history yet',
      forecastBasisPrefix: 'Forecast basis',
      added: 'Added',
      customTag: 'Custom',
    },
    cooking: {
      title: 'Cooking Assistant & Recipe Scaling',
      subtitle:
        'Scale verified kitchen recipes for any batch size, separate raw vs. cooked weights, and listen step-by-step hands-free.',
      searchRecipes: 'Search recipes...',
      createRecipe: 'Create Recipe',
      suggestWithAI: 'Draft Recipe with AI',
      desiredServings: 'Desired Servings',
      equipmentCapacity: 'Equipment Capacity',
      standardServings: 'Standard Servings',
      prepTime: 'Prep Time',
      cookTime: 'Cook Time',
      minutes: 'min',
      equipment: 'Equipment',
      batchesTitle: 'Equipment Batch Plan',
      batchFormulaNote: 'Batches = ceil(Desired Servings ÷ Equipment Capacity)',
      verifiedBadge: 'Verified Recipe',
      suggestedBadge: 'Suggested recipe: manager must verify',
      ingredientsTitle: 'Scaled Ingredients',
      rawWeight: 'Raw weight',
      cookedWeight: 'Cooked weight',
      stepsTitle: 'Cooking Steps',
      readAloudTitle: 'Hands-Free Read-Aloud',
      readIngredients: 'Read Ingredients',
      readSteps: 'Read Steps',
      readAll: 'Read Whole Recipe',
      play: 'Play',
      pause: 'Pause',
      resume: 'Resume',
      restart: 'Restart',
      repeatStep: 'Repeat Step',
      prevStep: 'Previous',
      nextStep: 'Next Step',
      stop: 'Stop',
      speed: 'Speed',
      noRecipeSelected: 'Select or create a recipe to view scaled quantities and batch steps.',
      stepLabel: 'Step',
    },
    voice: {
      title: 'Multilingual Voice Assistant',
      subtitle:
        'Speak or type kitchen commands in English, Tamil, or Hindi. Every action is verified and confirmed before saving.',
      tapToSpeak: 'TAP TO SPEAK',
      stateReady: 'Ready',
      stateListening: 'Listening...',
      stateProcessing: 'Processing...',
      stateSpeaking: 'Speaking...',
      tapToInterrupt: 'Tap again to interrupt speech',
      capabilityTitle: 'Device Voice Capability Check',
      voiceAvailable: 'Voice available',
      voiceUnavailable: 'Voice not available on this device',
      micUnavailableFallback:
        'Microphone speech recognition or language voice is unavailable on this device. Use the typed command box below.',
      typedCommandLabel: 'Typed Command Fallback',
      typedPlaceholder: 'e.g., I need chicken biryani for 600 people',
      sendCommand: 'Understand Command',
      recognizedText: 'Recognized / Entered Command',
      editTranscript: 'Edit before sending',
      sampleCommandsTitle: 'Try Sample Commands',
      samples: [
        'I need chicken biryani for 600 people.',
        'Add 200 plates of dosa.',
        'I have 50 kilograms of rice.',
        'How much food was wasted today?',
        'Record 12 kilograms of discarded rice.',
        'Give me the vegetable biryani recipe.',
      ],
      parsedSummaryTitle: 'Command Summary (Confirmation Required)',
      followUpNeeded: 'Missing Information',
      executeConfirmed: 'Confirm & Apply',
      voiceNotSupportedAlert: 'Voice capture is unavailable for this language on this device.',
    },
    reports: {
      title: 'Waste Reports & Analytics',
      subtitle:
        'Every number is computed directly from saved kitchen records. Demo records are strictly isolated.',
      daily: 'Daily',
      weekly: 'Weekly',
      monthly: 'Monthly',
      custom: 'Custom Range',
      startDate: 'Start Date',
      endDate: 'End Date',
      wasteRate: 'Waste Percentage',
      vsPreviousPeriod: 'vs. previous period',
      noPreviousData: 'No previous period records',
      potentialReduction: 'Potential Waste Reduction',
      potentialReductionNote: 'Gap between Prepared and Forecast (forecasted items only)',
      moneyLost: 'Estimated Cost Loss',
      moneyLostNote: 'Computed only for items with entered food cost',
      noCostsEntered: 'Enter food costs on items to track ₹ loss',
      mostWastedItems: 'Most Wasted Items',
      dailyTrendChart: 'Prepared vs. Consumed vs. Discarded',
      forecastAccuracyChart: 'Forecast Accuracy (Predicted vs. Actual Consumed)',
      forecastAccuracyNote: 'Shown only where forecasts have matching actual consumption records.',
      noForecastPairs: 'No matched forecast-to-outcome records in this period yet.',
      recordsLedger: 'Saved Production & Waste Loop Records',
      addRecord: 'Log Waste Entry',
      exportCsv: 'Export CSV',
      noRecordsInRange: 'No production or waste records found for this date range.',
      leftoverFormulaNote: 'Leftover = Prepared − Consumed (never counted as discarded waste)',
      validationErrorDiscarded: 'Discarded waste cannot exceed leftover food (Prepared − Consumed).',
      validationErrorConsumed: 'Consumed food cannot exceed prepared food.',
      actions: 'Actions',
      unit: 'Unit',
      unitsGeneric: 'units',
      predictedLabel: 'Predicted',
      actualConsumedLabel: 'Actual Consumed',
    },
  },

  ta: {
    brandName: 'WasteWise AI',
    tagline: 'புத்திசாலித்தனமாக கணிக்கவும். சரியாக சமைக்கவும். வீணாக்கத்தைக் குறைக்கவும்.',
    nav: {
      home: 'முகப்பு',
      prepare: 'உணவு தயாரிப்பு',
      cooking: 'சமையல் உதவியாளர்',
      voice: 'குரல் உதவியாளர்',
      reports: 'வீணாக்க அறிக்கைகள்',
    },
    common: {
      save: 'சேமி',
      cancel: 'ரத்து செய்',
      confirm: 'உறுதிப்படுத்து',
      delete: 'நீக்கு',
      edit: 'திருத்து',
      add: 'சேர்',
      search: 'தேடு',
      close: 'மூடு',
      loading: 'ஏற்றுகிறது...',
      savedSuccess: 'சமையலறைப் பதிவில் சேமிக்கப்பட்டது.',
      deletedSuccess: 'பதிவு நீக்கப்பட்டது.',
      updatedSuccess: 'பதிவு புதுப்பிக்கப்பட்டது.',
      comingSoon: 'விரைவில் வருகிறது',
      comingSoonMessage:
        'இந்த மொழிக்கான முழு ஆதரவு விரைவில் வருகிறது. இப்போது தொடர ஆங்கிலம், தமிழ் அல்லது இந்தியைத் தேர்ந்தெடுக்கவும்.',
      switchToWorkingLang: 'செயலில் உள்ள மொழியைத் தேர்ந்தெடுக்கவும்:',
      notEnoughData: 'போதுமான தரவு இன்னும் இல்லை',
      demoBanner: 'மாதிரித் தரவு: உண்மையான முடிவுகள் அல்ல',
      tryDemoData: 'மாதிரித் தரவை முயற்சிக்கவும்',
      clearDemoData: 'மாதிரித் தரவை அழிக்கவும்',
      switchToReal: 'உண்மையான சமையலறைத் தரவு',
      switchToDemo: 'மாதிரித் தரவு பயன்முறை',
      realModeLabel: 'உண்மையான சமையலறைப் பதிவுகள்',
      demoModeLabel: 'மாதிரித் தரவு பயன்முறை',
      confirmActionTitle: 'இந்தச் செயலை உறுதிப்படுத்தவும்',
      yesProceed: 'உறுதிப்படுத்தி சேமி',
      noGoBack: 'ரத்து செய்',
      managerEstimateNotice: 'மேலாளர் மதிப்பீடு, பழைய வரலாறு இல்லை',
      translationNotConfigured: 'மொழிபெயர்ப்பு சேவை அமைக்கப்படவில்லை',
      translateDynamic: 'உள்ளடக்கத்தை மொழிபெயர்',
      translating: 'மொழிபெயர்க்கிறது...',
    },
    units: {
      customers: 'வாடிக்கையாளர்கள்',
      plates: 'தட்டுகள்',
      servings: 'பரிமாறல்கள்',
      kilograms: 'கிலோகிராம்',
      grams: 'கிராம்',
      litres: 'லிட்டர்',
      millilitres: 'மில்லிலிட்டர்',
      pieces: 'எண்ணிக்கை',
    },
    mealPeriods: {
      breakfast: 'காலை உணவு',
      lunch: 'மதிய உணவு',
      dinner: 'இரவு உணவு',
      snacks: 'சிற்றுண்டி',
    },
    regions: {
      'Tamil Nadu': 'தமிழ்நாடு',
      Kerala: 'கேரளா',
      Karnataka: 'கர்நாடகா',
      'Andhra Pradesh': 'ஆந்திரப் பிரதேசம்',
      Telangana: 'தெலுங்கானா',
      Maharashtra: 'மகாராஷ்டிரா',
      Gujarat: 'குஜராத்',
      Rajasthan: 'ராஜஸ்தான்',
      Punjab: 'பஞ்சாப்',
      'West Bengal': 'மேற்கு வங்காளம்',
      'Uttar Pradesh': 'உத்தரப் பிரதேசம்',
      'Other Regions': 'பிற பகுதிகள்',
    },
    events: {
      normal: 'சாதாரண நாள் (1.0x)',
      exam: 'தேர்வு நாள் (1.15x)',
      holiday: 'விடுமுறை நாள் (0.75x)',
      rain: 'மழை நாள் (0.85x)',
      festival: 'திருவிழா / நிகழ்வு (1.25x)',
      custom: 'தனிப்பயன் காரணி',
    },
    confidence: {
      low: 'குறைந்த நம்பகத்தன்மை',
      medium: 'நடுத்தர நம்பகத்தன்மை',
      high: 'அதிக நம்பகத்தன்மை',
    },
    home: {
      welcome: 'சமையலறைக் கட்டுப்பாட்டு மையம்',
      subtitle:
        'ஒவ்வொரு சமையலறையும் யூகத்தில் சமைக்கிறது. உண்மையில் எவ்வளவு சாப்பிடப்பட்டது என்பதிலிருந்து WasteWise கற்றுக்கொண்டு, நாளை என்ன சமைக்க வேண்டும் என்பதை உங்கள் மொழியில் குரல் மூலம் சொல்கிறது.',
      todayOverview: 'இன்றைய சமையலறை நிலை',
      planned: 'திட்டமிட்டது',
      prepared: 'தயாரித்தது',
      consumed: 'உட்கொள்ளப்பட்டது',
      leftover: 'மீதமுள்ளது (வீண் அல்ல)',
      discarded: 'கொட்டப்பட்ட வீண்',
      nextMealForecast: 'அடுத்த வேளை உணவு கணிப்பு',
      impactMetricTitle: 'வீணாக்கக் குறைப்பு தாக்கம்',
      impactBaselinePrefix: 'முதல் வார அடிப்படை அளவை விட வீணாக்கம்',
      impactNeed7Days: 'போதுமான தரவு இல்லை (குறைந்தது 7 நாட்கள் உண்மையான பதிவுகள் தேவை)',
      quickActions: 'விரைவுச் செயல்கள்',
      planTomorrow: 'உணவு திட்டமிடல் & கணிப்பு',
      openCooking: 'சமையல் அளவு & செய்முறை',
      recordWaste: 'வீணாக்கப் பதிவு',
      recentActivity: 'சமீபத்திய சமையலறை நடவடிக்கைகள்',
      noRecentActivity:
        'இன்னும் சமையலறைப் பதிவுகள் சேமிக்கப்படவில்லை. உணவைத் திட்டமிடவும் அல்லது 4 வார மாதிரித் தரவை ஏற்றவும்.',
      aboutTitle: 'WasteWise AI பற்றி',
      aboutProblemTitle: 'பிரச்சனை',
      aboutProblemBody:
        'உலகளவில் உற்பத்தி செய்யப்படும் உணவில் சுமார் மூன்றில் ஒரு பங்கு வீணாகிறது (FAO). சமையலறைகள் அனுமானத்தில் அதிகம் சமைக்கின்றன.',
      aboutSolutionTitle: 'வீணாக்கச் சுழற்சி (Waste Loop)',
      aboutSolutionBody:
        'திட்டமிடு → தயாரி → பரிமாறு → சாப்பிட்டது, மீதம் & வீணானதைப் பதிவு செய் → கற்றுக்கொள் → நாளைக்குக் கணி.',
      aboutInnovationTitle: 'நேர்மையான சமையலறைக்காக',
      aboutInnovationBody:
        'கடந்த வார நுகர்வு அடிப்படையிலான வெளிப்படையான கணிப்பு, தமிழ், இந்தி & ஆங்கில குரல் கட்டுப்பாடு.',
      wasteLoopSteps: [
        '1. திட்டமிடு',
        '2. தயாரி',
        '3. பரிமாறு',
        '4. பதிவு செய்',
        '5. கற்றுக்கொள்',
        '6. கணி',
      ],
    },
    prepare: {
      title: 'உணவு தயாரிப்பு & திட்டமிடல்',
      subtitle:
        '50 முதல் 10,000+ நபர்கள் வரை திட்டமிடுங்கள். AI கணிப்பு மற்றும் உங்கள் கைமுறை அளவைத் தனித்தனியாகப் பாருங்கள்.',
      planDetails: 'உணவுத் திட்ட விவரம்',
      date: 'தேதி',
      mealPeriod: 'உணவு வேளை',
      eventFactor: 'நிகழ்வுக் காரணி (E)',
      factorMultiplier: 'பெருக்கி',
      foodSelectorTitle: 'பிராந்திய உணவுப் பட்டியல்',
      searchFoodsPlaceholder: 'உணவைத் தேடுங்கள் (எ.கா. இட்லி, பிரியாணி)...',
      allRegions: 'அனைத்துப் பகுதிகளும்',
      manageFoods: 'உணவுகளைச் சேர் / திருத்து',
      addCustomFood: 'புதிய உணவைச் சேர்',
      foodName: 'உணவின் பெயர்',
      region: 'பகுதி',
      defaultUnit: 'இயல்புநிலை அலகு',
      costPerUnitOptional: 'ஒரு அலகு விலை (₹, விருப்பத்தேர்வு)',
      addToPlan: 'திட்டத்தில் சேர்',
      plannedDishes: 'இந்த வேளையில் திட்டமிட்ட உணவுகள்',
      noDishesPlanned:
        'உணவுத் திட்டத்தை உருவாக்கப் பட்டியலிலிருந்து உணவுகளைத் தேர்ந்தெடுக்கவும்.',
      manualQuantity: 'கைமுறை அளவு (உங்கள் முடிவு)',
      aiSuggested: 'AI கணிப்புப் பரிந்துரை',
      useSuggestion: 'பரிந்துரையைப் பயன்படுத்து',
      actualPreparedLabel: 'உண்மையில் தயாரித்தது',
      saveMealPlan: 'உணவுத் திட்டத்தைச் சேமி',
      savedPlansTitle: 'சேமித்த உணவுத் திட்டங்கள் & வீணாக்கப் பதிவு',
      noSavedPlans: 'சேமித்த உணவுத் திட்டங்கள் இன்னும் இல்லை.',
      recordProductionTitle: 'பரிமாறியது, மீதம் & வீணானதைப் பதிவு செய்',
      recordWasteButton: 'தயாரிப்பு & வீணாக்கத்தைப் பதிவு செய்',
      ingredientPreview: 'தேவையான பொருட்கள் முன்னோட்டம்',
      batchesNeeded: 'தேவையான தொகுதிகள்',
      coldStartLabel: 'மேலாளர் மதிப்பீடு, பழைய வரலாறு இல்லை',
      forecastBasisPrefix: 'கணிப்பு அடிப்படை',
      added: 'சேர்க்கப்பட்டது',
      customTag: 'தனிப்பயன்',
    },
    cooking: {
      title: 'சமையல் உதவியாளர் & செய்முறை அளவீடு',
      subtitle:
        'எந்த எண்ணிக்கைக்கும் செய்முறையைக் கணக்கிடுங்கள், பச்சை மற்றும் சமைத்த எடையைத் தனித்தனியாகப் பாருங்கள்.',
      searchRecipes: 'செய்முறைகளைத் தேடு...',
      createRecipe: 'புதிய செய்முறை',
      suggestWithAI: 'AI மூலம் வரைவு செய்முறை',
      desiredServings: 'தேவையான பரிமாறல்கள்',
      equipmentCapacity: 'பாத்திரம் / உபகரண கொள்ளளவு',
      standardServings: 'அடிப்படைப் பரிமாறல்கள்',
      prepTime: 'தயாரிப்பு நேரம்',
      cookTime: 'சமையல் நேரம்',
      minutes: 'நிமிடங்கள்',
      equipment: 'சமையல் உபகரணம்',
      batchesTitle: 'உபகரணத் தொகுதி திட்டம்',
      batchFormulaNote: 'தொகுதிகள் = ceil(தேவையான அளவு ÷ பாத்திரக் கொள்ளளவு)',
      verifiedBadge: 'சரிபார்க்கப்பட்ட செய்முறை',
      suggestedBadge: 'பரிந்துரைக்கப்பட்ட செய்முறை: மேலாளர் சரிபார்க்க வேண்டும்',
      ingredientsTitle: 'கணக்கிடப்பட்ட பொருட்கள்',
      rawWeight: 'சமைக்காத எடை',
      cookedWeight: 'சமைத்த எடை',
      stepsTitle: 'சமையல் படிகள்',
      readAloudTitle: 'குரல் மூலம் வாசிப்பு',
      readIngredients: 'பொருட்களை வாசி',
      readSteps: 'படிகளை வாசி',
      readAll: 'முழு செய்முறையையும் வாசி',
      play: 'இயக்கு',
      pause: 'இடைநிறுத்து',
      resume: 'தொடர்',
      restart: 'மீண்டும் தொடங்கு',
      repeatStep: 'படியை மீண்டும் சொல்',
      prevStep: 'முந்தைய படி',
      nextStep: 'அடுத்த படி',
      stop: 'நிறுத்து',
      speed: 'வேகம்',
      noRecipeSelected: 'செய்முறையைத் தேர்ந்தெடுக்கவும் அல்லது உருவாக்கவும்.',
      stepLabel: 'படி',
    },
    voice: {
      title: 'பன்மொழி குரல் உதவியாளர்',
      subtitle:
        'தமிழ், ஆங்கிலம் அல்லது இந்தியில் பேசுங்கள் அல்லது தட்டச்சு செய்யுங்கள். சேமிப்பதற்கு முன் உறுதிப்படுத்தல் கேட்கப்படும்.',
      tapToSpeak: 'பேசத் தட்டவும்',
      stateReady: 'தயார்',
      stateListening: 'கேட்கிறது...',
      stateProcessing: 'செயலாக்குகிறது...',
      stateSpeaking: 'பேசுகிறது...',
      tapToInterrupt: 'நிறுத்த மீண்டும் தட்டவும்',
      capabilityTitle: 'சாதன குரல் ஆதரவு நிலை',
      voiceAvailable: 'குரல் வசதி உள்ளது',
      voiceUnavailable: 'இந்த சாதனத்தில் குரல் வசதி இல்லை',
      micUnavailableFallback:
        'இந்த சாதனத்தில் குரல் அங்கீகாரம் அல்லது மொழிக் குரல் இல்லை. கீழே உள்ள தட்டச்சுப் பெட்டியைப் பயன்படுத்தவும்.',
      typedCommandLabel: 'தட்டச்சு கட்டளைப் பெட்டி',
      typedPlaceholder: 'எ.கா. 600 நபர்களுக்கு சிக்கன் பிரியாணி தேவை',
      sendCommand: 'கட்டளையைப் புரிந்துகொள்',
      recognizedText: 'உணரப்பட்ட / தட்டச்சு செய்த கட்டளை',
      editTranscript: 'அனுப்பும் முன் திருத்தவும்',
      sampleCommandsTitle: 'மாதிரி கட்டளைகளை முயற்சிக்கவும்',
      samples: [
        '600 நபர்களுக்கு சிக்கன் பிரியாணி தேவை.',
        '200 தட்டு தோசை சேர்க்கவும்.',
        'என்னிடம் 50 கிலோ அரிசி உள்ளது.',
        'இன்று எவ்வளவு உணவு வீணானது?',
        '12 கிலோ அரிசி வீணானதாகப் பதிவு செய்.',
        'வெஜிடபிள் பிரியாணி செய்முறை கொடு.',
      ],
      parsedSummaryTitle: 'கட்டளைச் சுருக்கம் (உறுதிப்படுத்தல் தேவை)',
      followUpNeeded: 'கூடுதல் தகவல் தேவை',
      executeConfirmed: 'உறுதிப்படுத்திச் செயல்படுத்து',
      voiceNotSupportedAlert: 'இந்த சாதனத்தில் இந்த மொழிக்குக் குரல் பதிவு வசதி இல்லை.',
    },
    reports: {
      title: 'வீணாக்க அறிக்கைகள் & பகுப்பாய்வு',
      subtitle:
        'ஒவ்வொரு எண்ணும் சேமித்த பதிவுகளிலிருந்து கணக்கிடப்படுகிறது. மாதிரித் தரவு தனியாக வைக்கப்படுகிறது.',
      daily: 'தினசரி',
      weekly: 'வாராந்திர',
      monthly: 'மாதாந்திர',
      custom: 'தனிப்பயன் தேதி',
      startDate: 'தொடக்கத் தேதி',
      endDate: 'இறுதித் தேதி',
      wasteRate: 'வீணாக்க சதவீதம்',
      vsPreviousPeriod: 'முந்தைய காலத்துடன் ஒப்பீடு',
      noPreviousData: 'முந்தைய காலப் பதிவுகள் இல்லை',
      potentialReduction: 'குறைக்கக்கூடிய வீணாக்கம்',
      potentialReductionNote: 'தயாரிப்புக்கும் கணிப்புக்கும் இடையிலான வேறுபாடு',
      moneyLost: 'மதிப்பிடப்பட்ட பண இழப்பு',
      moneyLostNote: 'உணவு விலை உள்ளிடப்பட்ட பொருட்களுக்கு மட்டும்',
      noCostsEntered: 'பண இழப்பைக் காண உணவு விலையை உள்ளிடவும்',
      mostWastedItems: 'அதிகம் வீணான உணவுகள்',
      dailyTrendChart: 'தயாரித்தது vs உட்கொள்ளப்பட்டது vs வீணானது',
      forecastAccuracyChart: 'கணிப்புத் துல்லியம் (கணித்ததும் உண்மை நுகர்வும்)',
      forecastAccuracyNote: 'கணிப்பும் உண்மைப் பதிவும் உள்ள இடங்களில் மட்டும் காட்டப்படும்.',
      noForecastPairs: 'இந்தக் காலத்தில் ஒப்பிடப்பட்ட கணிப்புப் பதிவுகள் இல்லை.',
      recordsLedger: 'சேமித்த தயாரிப்பு & வீணாக்கப் பதிவுகள்',
      addRecord: 'வீணாக்கப் பதிவைச் சேர்',
      exportCsv: 'CSV ஏற்றுமதி',
      noRecordsInRange: 'இந்தத் தேதிகளில் பதிவுகள் எதுவும் இல்லை.',
      leftoverFormulaNote: 'மீதம் = தயாரித்தது − உட்கொள்ளப்பட்டது (வீணாகக் கருதப்படாது)',
      validationErrorDiscarded: 'வீணான அளவு மீதமுள்ள அளவை (தயாரித்தது − சாப்பிட்டது) விட அதிகமாக இருக்கக்கூடாது.',
      validationErrorConsumed: 'உட்கொண்ட அளவு தயாரித்த அளவை விட அதிகமாக இருக்கக்கூடாது.',
      actions: 'செயல்கள்',
      unit: 'அலகு',
      unitsGeneric: 'அலகுகள்',
      predictedLabel: 'கணிக்கப்பட்டது',
      actualConsumedLabel: 'உண்மை நுகர்வு',
    },
  },

  hi: {
    brandName: 'WasteWise AI',
    tagline: 'सही अनुमान लगाएं। सही मात्रा पकाएं। बर्बादी कम करें।',
    nav: {
      home: 'होम',
      prepare: 'भोजन तैयारी',
      cooking: 'कुकिंग असिस्टेंट',
      voice: 'वॉइस असिस्टेंट',
      reports: 'बर्बादी रिपोर्ट',
    },
    common: {
      save: 'सहेजें',
      cancel: 'रद्द करें',
      confirm: 'पुष्टि करें',
      delete: 'हटाएं',
      edit: 'संपादित करें',
      add: 'जोड़ें',
      search: 'खोजें',
      close: 'बंद करें',
      loading: 'लोड हो रहा है...',
      savedSuccess: 'रसोई रिकॉर्ड में सहेजा गया।',
      deletedSuccess: 'रिकॉर्ड हटाया गया।',
      updatedSuccess: 'रिकॉर्ड अपडेट किया गया।',
      comingSoon: 'जल्द आ रहा है',
      comingSoonMessage:
        'इस भाषा के लिए पूर्ण सहायता जल्द आ रही है। अभी जारी रखने के लिए अंग्रेज़ी, तमिल या हिंदी चुनें।',
      switchToWorkingLang: 'सक्रिय भाषा चुनें:',
      notEnoughData: 'अभी पर्याप्त डेटा नहीं है',
      demoBanner: 'डेमो डेटा: वास्तविक परिणाम नहीं',
      tryDemoData: 'डेमो डेटा आज़माएं',
      clearDemoData: 'डेमो डेटा हटाएं',
      switchToReal: 'वास्तविक रसोई डेटा देखें',
      switchToDemo: 'डेमो सैंडबॉक्स देखें',
      realModeLabel: 'वास्तविक रसोई रिकॉर्ड',
      demoModeLabel: 'डेमो सैंडबॉक्स मोड',
      confirmActionTitle: 'कृपया इस कार्य की पुष्टि करें',
      yesProceed: 'पुष्टि करें और सहेजें',
      noGoBack: 'रद्द करें',
      managerEstimateNotice: 'प्रबंधक का अनुमान, अभी कोई इतिहास नहीं',
      translationNotConfigured: 'अनुवाद सेवा कॉन्फ़िगर नहीं है',
      translateDynamic: 'सामग्री अनुवाद करें',
      translating: 'अनुवाद हो रहा है...',
    },
    units: {
      customers: 'ग्राहक',
      plates: 'प्लेट',
      servings: 'सर्विंग',
      kilograms: 'किलोग्राम',
      grams: 'ग्राम',
      litres: 'लीटर',
      millilitres: 'मिलीलीटर',
      pieces: 'पीस',
    },
    mealPeriods: {
      breakfast: 'नाश्ता',
      lunch: 'दोपहर का भोजन',
      dinner: 'रात का भोजन',
      snacks: 'स्नैक्स',
    },
    regions: {
      'Tamil Nadu': 'तमिलनाडु',
      Kerala: 'केरल',
      Karnataka: 'कर्नाटक',
      'Andhra Pradesh': 'आंध्र प्रदेश',
      Telangana: 'तेलंगाना',
      Maharashtra: 'महाराष्ट्र',
      Gujarat: 'गुजरात',
      Rajasthan: 'राजस्थान',
      Punjab: 'पंजाब',
      'West Bengal': 'पश्चिम बंगाल',
      'Uttar Pradesh': 'उत्तर प्रदेश',
      'Other Regions': 'अन्य क्षेत्र',
    },
    events: {
      normal: 'सामान्य दिन (1.0x)',
      exam: 'परीक्षा का दिन (1.15x)',
      holiday: 'अवकाश (0.75x)',
      rain: 'बारिश का दिन (0.85x)',
      festival: 'त्योहार / विशेष अवसर (1.25x)',
      custom: 'कस्टम गुणक',
    },
    confidence: {
      low: 'कम विश्वास स्तर',
      medium: 'मध्यम विश्वास स्तर',
      high: 'उच्च विश्वास स्तर',
    },
    home: {
      welcome: 'किचन कमांड सेंटर',
      subtitle:
        'हर रसोई अंदाज़े से खाना बनाती है। WasteWise वास्तव में खाए गए भोजन से सीखता है और आपको आपकी भाषा में बोलकर बताता है कि कल कितना बनाना है।',
      todayOverview: 'आज की रसोई स्थिति',
      planned: 'योजनाबद्ध',
      prepared: 'तैयार किया गया',
      consumed: 'खपत हुआ',
      leftover: 'बचा हुआ (बर्बादी नहीं)',
      discarded: 'फेंका गया कचरा',
      nextMealForecast: 'अगले भोजन का पूर्वानुमान',
      impactMetricTitle: 'बर्बादी में बदलाव',
      impactBaselinePrefix: 'पहले सप्ताह के आधार से बर्बादी',
      impactNeed7Days: 'अभी पर्याप्त डेटा नहीं है (कम से कम 7 दिनों के वास्तविक रिकॉर्ड चाहिए)',
      quickActions: 'त्वरित कार्य',
      planTomorrow: 'भोजन योजना और पूर्वानुमान',
      openCooking: 'रेसिपी स्केलिंग और कुकिंग',
      recordWaste: 'वेस्ट लूप दर्ज करें',
      recentActivity: 'हाल की रसोई गतिविधि',
      noRecentActivity:
        'अभी तक कोई रिकॉर्ड नहीं सहेजा गया है। भोजन योजना बनाएं या 4 सप्ताह का डेमो सैंडबॉक्स लोड करें।',
      aboutTitle: 'WasteWise AI के बारे में',
      aboutProblemTitle: 'समस्या',
      aboutProblemBody:
        'दुनिया भर में उत्पादित लगभग एक-तिहाई भोजन बर्बाद हो जाता है (FAO)। रसोई में अक्सर अंदाज़े से ज़्यादा खाना पक जाता है।',
      aboutSolutionTitle: 'वेस्ट लूप (Waste Loop)',
      aboutSolutionBody:
        'योजना → तैयारी → परोसना → खपत, बचा और फेंका गया दर्ज करना → सीखना → कल का अनुमान लगाना।',
      aboutInnovationTitle: 'ईमानदार रसोई के लिए',
      aboutInnovationBody:
        'पारदर्शी साप्ताहिक खपत पूर्वानुमान, हिंदी, तमिल और अंग्रेज़ी में आवाज़ नियंत्रण, और वास्तविक डेटा पर आधारित रिपोर्ट।',
      wasteLoopSteps: [
        '1. योजना',
        '2. तैयारी',
        '3. परोसें',
        '4. दर्ज करें',
        '5. सीखें',
        '6. पूर्वानुमान',
      ],
    },
    prepare: {
      title: 'भोजन तैयारी और योजनाकार',
      subtitle:
        '50 से 10,000+ लोगों के लिए योजना बनाएं, मैनुअल मात्रा और AI पूर्वानुमान अलग-अलग देखें, और वेस्ट लूप रिकॉर्ड करें।',
      planDetails: 'भोजन योजना विवरण',
      date: 'तिथि',
      mealPeriod: 'भोजन समय',
      eventFactor: 'इवेंट कारक (E)',
      factorMultiplier: 'गुणक',
      foodSelectorTitle: 'क्षेत्रीय व्यंजन चयनकर्ता',
      searchFoodsPlaceholder: 'व्यंजन खोजें (जैसे इडली, बिरयानी, चपाती)...',
      allRegions: 'सभी क्षेत्र',
      manageFoods: 'व्यंजन जोड़ें / संपादित करें',
      addCustomFood: 'नया व्यंजन जोड़ें',
      foodName: 'व्यंजन का नाम',
      region: 'क्षेत्र',
      defaultUnit: 'डिफ़ॉल्ट इकाई',
      costPerUnitOptional: 'प्रति इकाई लागत (₹, वैकल्पिक)',
      addToPlan: 'योजना में जोड़ें',
      plannedDishes: 'इस भोजन योजना में व्यंजन',
      noDishesPlanned:
        'अपनी भोजन योजना बनाने और पूर्वानुमान देखने के लिए क्षेत्रीय सूची से व्यंजन चुनें।',
      manualQuantity: 'मैनुअल मात्रा (आपका निर्णय)',
      aiSuggested: 'AI पूर्वानुमान सुझाव',
      useSuggestion: 'सुझाव कॉपी करें',
      actualPreparedLabel: 'वास्तव में तैयार',
      saveMealPlan: 'भोजन योजना सहेजें',
      savedPlansTitle: 'सहेजी गई योजनाएं और वेस्ट लूप लॉगिंग',
      noSavedPlans: 'अभी कोई भोजन योजना सहेजी नहीं गई है।',
      recordProductionTitle: 'परोसा गया, बचा हुआ और फेंका गया दर्ज करें',
      recordWasteButton: 'उत्पादन और बर्बादी दर्ज करें',
      ingredientPreview: 'सामग्री गणना पूर्वावलोकन',
      batchesNeeded: 'आवश्यक बैच',
      coldStartLabel: 'प्रबंधक का अनुमान, अभी कोई इतिहास नहीं',
      forecastBasisPrefix: 'पूर्वानुमान आधार',
      added: 'जोड़ा गया',
      customTag: 'कस्टम',
    },
    cooking: {
      title: 'कुकिंग असिस्टेंट और रेसिपी स्केलिंग',
      subtitle:
        'किसी भी संख्या के लिए रेसिपी स्केल करें, कच्चा और पका हुआ वज़न अलग देखें, और चरण-दर-चरण सुनें।',
      searchRecipes: 'रेसिपी खोजें...',
      createRecipe: 'नई रेसिपी बनाएं',
      suggestWithAI: 'AI से ड्राफ्ट रेसिपी बनाएं',
      desiredServings: 'आवश्यक सर्विंग्स',
      equipmentCapacity: 'बर्तन / उपकरण क्षमता',
      standardServings: 'मानक सर्विंग्स',
      prepTime: 'तैयारी समय',
      cookTime: 'पकाने का समय',
      minutes: 'मिनट',
      equipment: 'उपकरण',
      batchesTitle: 'उपकरण बैच योजना',
      batchFormulaNote: 'बैच = ceil(आवश्यक सर्विंग्स ÷ उपकरण क्षमता)',
      verifiedBadge: 'सत्यापित रेसिपी',
      suggestedBadge: 'सुझाई गई रेसिपी: प्रबंधक द्वारा सत्यापन आवश्यक',
      ingredientsTitle: 'स्केल की गई सामग्री',
      rawWeight: 'कच्चा वज़न',
      cookedWeight: 'पका हुआ वज़न',
      stepsTitle: 'पकाने के चरण',
      readAloudTitle: 'बोलकर सुनाएं',
      readIngredients: 'सामग्री सुनें',
      readSteps: 'चरण सुनें',
      readAll: 'पूरी रेसिपी सुनें',
      play: 'चलाएं',
      pause: 'रोकें',
      resume: 'जारी रखें',
      restart: 'फिर से शुरू करें',
      repeatStep: 'चरण दोहराएं',
      prevStep: 'पिछला चरण',
      nextStep: 'अगला चरण',
      stop: 'बंद करें',
      speed: 'गति',
      noRecipeSelected: 'मात्रा और चरण देखने के लिए कोई रेसिपी चुनें या बनाएं।',
      stepLabel: 'चरण',
    },
    voice: {
      title: 'बहुभाषी वॉइस असिस्टेंट',
      subtitle:
        'हिंदी, तमिल या अंग्रेज़ी में बोलें या टाइप करें। सहेजने से पहले हर कार्रवाई की पुष्टि की जाती है।',
      tapToSpeak: 'बोलने के लिए टैप करें',
      stateReady: 'तैयार',
      stateListening: 'सुन रहा है...',
      stateProcessing: 'प्रोसेस हो रहा है...',
      stateSpeaking: 'बोल रहा है...',
      tapToInterrupt: 'रोकने के लिए फिर टैप करें',
      capabilityTitle: 'डिवाइस वॉइस क्षमता जांच',
      voiceAvailable: 'वॉइस उपलब्ध है',
      voiceUnavailable: 'इस डिवाइस पर वॉइस उपलब्ध नहीं है',
      micUnavailableFallback:
        'इस डिवाइस पर स्पीच रिकग्निशन या भाषा की आवाज़ उपलब्ध नहीं है। नीचे टाइप किए गए कमांड बॉक्स का उपयोग करें।',
      typedCommandLabel: 'टाइप किया गया कमांड बॉक्स',
      typedPlaceholder: 'जैसे: मुझे 600 लोगों के लिए चिकन बिरयानी चाहिए',
      sendCommand: 'कमांड समझें',
      recognizedText: 'पहचाना गया / लिखा गया कमांड',
      editTranscript: 'भेजने से पहले संपादित करें',
      sampleCommandsTitle: 'उदाहरण कमांड आज़माएं',
      samples: [
        'मुझे 600 लोगों के लिए चिकन बिरयानी चाहिए।',
        '200 प्लेट डोसा जोड़ें।',
        'मेरे पास 50 किलोग्राम चावल है।',
        'आज कितना खाना बर्बाद हुआ?',
        '12 किलोग्राम फेंके गए चावल दर्ज करें।',
        'मुझे वेजिटेबल बिरयानी की रेसिपी दें।',
      ],
      parsedSummaryTitle: 'कमांड सारांश (पुष्टि आवश्यक)',
      followUpNeeded: 'अतिरिक्त जानकारी चाहिए',
      executeConfirmed: 'पुष्टि करें और लागू करें',
      voiceNotSupportedAlert: 'इस डिवाइस पर इस भाषा के लिए वॉइस इनपुट उपलब्ध नहीं है।',
    },
    reports: {
      title: 'बर्बादी रिपोर्ट और विश्लेषण',
      subtitle:
        'हर संख्या सहेजे गए वास्तविक रिकॉर्ड से गणना की जाती है। डेमो डेटा अलग रखा जाता है।',
      daily: 'दैनिक',
      weekly: 'साप्ताहिक',
      monthly: 'मासिक',
      custom: 'कस्टम अवधि',
      startDate: 'प्रारंभ तिथि',
      endDate: 'अंतिम तिथि',
      wasteRate: 'बर्बादी प्रतिशत',
      vsPreviousPeriod: 'पिछली अवधि की तुलना में',
      noPreviousData: 'पिछली अवधि का कोई रिकॉर्ड नहीं',
      potentialReduction: 'संभावित बर्बादी में कमी',
      potentialReductionNote: 'तैयार मात्रा और पूर्वानुमान के बीच का अंतर',
      moneyLost: 'अनुमानित आर्थिक नुकसान',
      moneyLostNote: 'केवल उन व्यंजनों के लिए जिनकी लागत दर्ज है',
      noCostsEntered: 'आर्थिक नुकसान देखने के लिए व्यंजनों की लागत दर्ज करें',
      mostWastedItems: 'सबसे ज़्यादा बर्बाद हुए व्यंजन',
      dailyTrendChart: 'तैयार बनाम खपत बनाम फेंका गया',
      forecastAccuracyChart: 'पूर्वानुमान सटीकता (अनुमानित बनाम वास्तविक खपत)',
      forecastAccuracyNote: 'केवल वहीं दिखाया जाता है जहाँ पूर्वानुमान और वास्तविक खपत दोनों हैं।',
      noForecastPairs: 'इस अवधि में तुलना के लिए कोई पूर्वानुमान रिकॉर्ड नहीं है।',
      recordsLedger: 'सहेजे गए उत्पादन और वेस्ट लूप रिकॉर्ड',
      addRecord: 'बर्बादी रिकॉर्ड जोड़ें',
      exportCsv: 'CSV निर्यात करें',
      noRecordsInRange: 'इस तिथि सीमा में कोई रिकॉर्ड नहीं मिला।',
      leftoverFormulaNote: 'बचा हुआ = तैयार − खपत (इसे फेंकी गई बर्बादी नहीं माना जाता)',
      validationErrorDiscarded: 'फेंकी गई बर्बादी बचे हुए भोजन (तैयार − खपत) से अधिक नहीं हो सकती।',
      validationErrorConsumed: 'खपत किया गया भोजन तैयार भोजन से अधिक नहीं हो सकता।',
      actions: 'कार्रवाई',
      unit: 'इकाई',
      unitsGeneric: 'इकाइयाँ',
      predictedLabel: 'अनुमानित',
      actualConsumedLabel: 'वास्तविक खपत',
    },
  },
};

export function getFoodDisplayName(
  item: { name: string; nameTa?: string; nameHi?: string },
  lang: WorkingLanguage
): string {
  if (lang === 'ta' && item.nameTa) return item.nameTa;
  if (lang === 'hi' && item.nameHi) return item.nameHi;
  return item.name;
}
