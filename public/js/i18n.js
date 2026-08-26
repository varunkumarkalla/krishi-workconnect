// Internationalization (i18n) definitions for Krishi WorkConnect (English & Telugu)

const translations = {
  en: {
    appTitle: 'Krishi WorkConnect',
    appSubtitle: 'Village-level Agricultural Employment Platform',
    language: 'Language',
    login: 'Login',
    register: 'Register',
    logout: 'Logout',
    demoAccounts: 'Quick Demo Switch',
    resetDemo: '🔄 Reset Demo Data',
    farmerRole: 'Farmer',
    workerRole: 'Worker',
    village: 'Village',
    phone: 'Phone Number',
    password: 'Password',
    name: 'Full Name',
    role: 'User Role',
    
    // Worker view
    availableJobsTitle: 'Available Farm Jobs',
    availableJobsSubtitle: 'Find daily farm work near your village with guaranteed direct pay',
    filterByVillage: 'Filter by Village',
    allVillages: 'All Villages',
    searchPlaceholder: 'Search by crop, work type, village...',
    noJobsFound: 'No available jobs matching your criteria.',
    crop: 'Crop',
    workType: 'Work Type',
    date: 'Date',
    time: 'Time',
    workersNeeded: 'Workers Needed',
    wage: 'Wage',
    wagePerDay: '/ worker / day',
    location: 'Field Location',
    description: 'Description',
    farmerContact: 'Farmer Contact',
    viewDetails: 'View Details',
    callFarmer: 'Call Farmer',
    whatsApp: 'WhatsApp',
    applyNow: 'Express Interest',
    applied: 'Interest Sent ✓',
    confirmed: 'Confirmed ✓',
    rejected: 'Rejected',
    
    // Worker tabs
    tabAvailableJobs: '🌾 Available Jobs',
    tabMyWork: '📋 My Upcoming Work',
    tabHistory: '💰 Work History & Pay',
    
    // Farmer view
    farmerDashboard: 'Farmer Dashboard',
    createJobWithAi: '✨ Create Job with AI',
    createJobManual: '➕ Post New Job',
    myActiveJobs: 'My Active Job Postings',
    noFarmerJobs: 'You have not posted any jobs yet. Use AI or the button above to post one!',
    applicants: 'Interested Workers',
    noApplicants: 'No workers have applied yet.',
    confirmWorker: 'Confirm',
    rejectWorker: 'Reject',
    attendance: 'Attendance',
    markPresent: 'Present',
    markAbsent: 'Absent',
    payment: 'Payment',
    markPaid: 'Mark Paid',
    markPending: 'Pending',
    statusPaid: 'PAID ✓',
    statusPending: 'PAYMENT PENDING',
    completeJob: 'Mark Job Completed',
    cancelJob: 'Cancel Job',
    
    // AI Modal
    aiModalTitle: 'Create Job with AI (Telugu / English)',
    aiModalSubtitle: 'Type or speak naturally in Telugu or English. AI will extract all details for your review before publishing.',
    aiPromptPlaceholder: 'e.g. రేపు ఉదయం 10 మంది కావాలి వరి కోతకు. ఒక్కొక్కరికి రోజుకు 600 రూపాయలు ఇస్తాను. రామాలయం దగ్గర పొలం.',
    aiExampleBtn1: '🌾 Telugu: Paddy Harvest',
    aiExampleBtn2: '🌿 Telugu: Cotton Picking',
    aiExampleBtn3: '🌶️ English: Chilli Harvest',
    aiExampleBtn4: '🌽 English: Maize Planting',
    aiExtractBtn: '🤖 Extract Job Details with AI',
    aiReviewTitle: 'Review & Confirm Job Details',
    aiReviewNote: '⚠️ Please verify the extracted fields below before publishing. AI will never publish automatically.',
    publishJobBtn: '🚀 Confirm & Publish Job',
    cancelBtn: 'Cancel',
    saveBtn: 'Save Changes',
    
    // Job Details Modal
    jobDetailsTitle: 'Job Details & Direct Contact',
    contactFarmerDirectly: 'Contact Farmer Directly',
    safetyNotice: '🛡️ Krishi Wage Guarantee: Farmer pays directly at the field upon completion.',

    // Status badges
    statusOpen: 'OPEN FOR WORKERS',
    statusFull: 'WORKERS FULL',
    statusInProgress: 'WORK IN PROGRESS',
    statusCompleted: 'COMPLETED',
    statusCancelled: 'CANCELLED',
    
    // History & earnings
    totalEarned: 'Total Wages Earned',
    jobsCompleted: 'Completed Jobs',
    pendingWages: 'Pending Wages',
    
    // Alerts
    success: 'Success',
    error: 'Error'
  },
  
  te: {
    appTitle: 'కృషి వర్క్‌కనెక్ట్',
    appSubtitle: 'గ్రామీణ వ్యవసాయ ఉపాధి వేదిక - రైతు మరియు కూలీల అనుసంధానం',
    language: 'భాష',
    login: 'లాగిన్',
    register: 'నమోదు చేసుకోండి',
    logout: 'లాగౌట్',
    demoAccounts: 'డెమో ఖాతాలు (టెస్ట్)',
    resetDemo: '🔄 డెమో డేటా రీసెట్',
    farmerRole: 'రైతు (Farmer)',
    workerRole: 'కూలీ / వ్యవసాయ శ్రామికుడు (Worker)',
    village: 'గ్రామం',
    phone: 'ఫోన్ నంబర్',
    password: 'పాస్‌వర్డ్',
    name: 'పూర్తి పేరు',
    role: 'పాత్ర (Role)',
    
    // Worker view
    availableJobsTitle: 'అందుబాటులో ఉన్న వ్యవసాయ పనులు',
    availableJobsSubtitle: 'మీ గ్రామంలో మరియు సమీపంలో రోజువారీ వ్యవసాయ పనులు కనుగొనండి',
    filterByVillage: 'గ్రామం ప్రకారం ఫిల్టర్ చేయండి',
    allVillages: 'అన్ని గ్రామాలు',
    searchPlaceholder: 'పంట, పని రకం, గ్రామం వారీగా వెతకండి...',
    noJobsFound: 'మీ ఎంపికకు తగిన పనులు ప్రస్తుతం అందుబాటులో లేవు.',
    crop: 'పంట',
    workType: 'పని రకం',
    date: 'తేదీ',
    time: 'సమయం',
    workersNeeded: 'అవసరమైన కూలీలు',
    wage: 'కూలీ రేటు',
    wagePerDay: '/ ఒక్కొక్కరికి / రోజుకు',
    location: 'పొలం స్థలం / ల్యాండ్‌మార్క్',
    description: 'వివరాలు',
    farmerContact: 'రైతు సంప్రదింపు నంబర్',
    viewDetails: 'పూర్తి వివరాలు',
    callFarmer: 'రైతుకు కాల్ చేయండి',
    whatsApp: 'వాట్సాప్ సందేశం',
    applyNow: 'పని కావాలని తెలపండి (Apply)',
    applied: 'దరఖాస్తు చేయబడింది ✓',
    confirmed: 'నిర్ధారించబడింది ✓',
    rejected: 'తిరస్కరించబడింది',
    
    // Worker tabs
    tabAvailableJobs: '🌾 అందుబాటులో ఉన్న పనులు',
    tabMyWork: '📋 రాబోయే పనులు',
    tabHistory: '💰 చేసిన పనులు & ఆదాయం',
    
    // Farmer view
    farmerDashboard: 'రైతు డాష్‌బోర్డ్',
    createJobWithAi: '✨ AI తో పని సృష్టించండి',
    createJobManual: '➕ కొత్త పనిని పోస్ట్ చేయండి',
    myActiveJobs: 'నా ప్రస్తుత పనుల జాబితా',
    noFarmerJobs: 'మీరు ఇంకా ఎటువంటి పనిని పోస్ట్ చేయలేదు. AI సహాయంతో లేదా పైన ఉన్న బటన్ ద్వారా పోస్ట్ చేయండి!',
    applicants: 'ఆసక్తి చూపిన కూలీలు',
    noApplicants: 'ఇంకా ఎవరూ దరఖాస్తు చేయలేదు.',
    confirmWorker: 'నిర్ధారించండి',
    rejectWorker: 'వద్దు',
    attendance: 'హాజరు (Attendance)',
    markPresent: 'హాజరు (Present)',
    markAbsent: 'గైర్హాజరు (Absent)',
    payment: 'కూలీ చెల్లింపు',
    markPaid: 'చెల్లించాము (Paid)',
    markPending: 'బాకీ (Pending)',
    statusPaid: 'చెల్లించబడింది ✓',
    statusPending: 'చెల్లింపు పెండింగ్',
    completeJob: 'పని పూర్తయిందిగా గుర్తించండి',
    cancelJob: 'పని రద్దు చేయండి',
    
    // AI Modal
    aiModalTitle: 'AI తో సులభంగా పని నమోదు (తెలుగు / ఇంగ్లీష్)',
    aiModalSubtitle: 'మీరు సాధారణంగా తెలుగు లేదా ఇంగ్లీషులో మాట్లాడినట్లుగా రాయండి. AI వివరాలు సరిచూసుకునేలా చూపిస్తుంది.',
    aiPromptPlaceholder: 'ఉదాహరణకు: రేపు ఉదయం 10 మంది కావాలి వరి కోతకు. ఒక్కొక్కరికి రోజుకు 600 రూపాయలు ఇస్తాను. రామాలయం దగ్గర పొలం.',
    aiExampleBtn1: '🌾 తెలుగు: వరి కోత',
    aiExampleBtn2: '🌿 తెలుగు: ప్రత్తి తీత',
    aiExampleBtn3: '🌶️ ఇంగ్లీష్: మిర్చి కోత',
    aiExampleBtn4: '🌽 ఇంగ్లీష్: మొక్కజొన్న నాట్లు',
    aiExtractBtn: '🤖 AI ద్వారా వివరాలు తీయండి',
    aiReviewTitle: 'పని వివరాల సమీక్ష & నిర్ధారణ',
    aiReviewNote: '⚠️ ప్రచురించే ముందు క్రింది వివరాలను సరిచూసుకోండి. AI స్వయంచాలకంగా ప్రచురించదు.',
    publishJobBtn: '🚀 పనిని ప్రచురించండి',
    cancelBtn: 'రద్దు చేయండి',
    saveBtn: 'మార్పులు భద్రపరచండి',
    
    // Job Details Modal
    jobDetailsTitle: 'పని వివరాలు & సంప్రదింపు',
    contactFarmerDirectly: 'రైతును నేరుగా సంప్రదించండి',
    safetyNotice: '🛡️ కృషి వేతన భరోసా: పని ముగిసిన వెంటనే పొలం వద్దే నేరుగా కూలీ చెల్లించబడుతుంది.',

    // Status badges
    statusOpen: 'కూలీల కోసం తెరచి ఉంది',
    statusFull: 'కూలీలు పూర్తయ్యారు',
    statusInProgress: 'పని జరుగుతోంది',
    statusCompleted: 'పని పూర్తయింది',
    statusCancelled: 'రద్దు చేయబడింది',
    
    // History & earnings
    totalEarned: 'మొత్తం సంపాదించిన కూలీ',
    jobsCompleted: 'పూర్తి చేసిన పనులు',
    pendingWages: 'రావలసిన పెండింగ్ కూలీ',
    
    // Alerts
    success: 'విజయవంతం',
    error: 'లోపం'
  }
};

let currentLanguage = localStorage.getItem('krishi_lang') || 'en';

function setLanguage(lang) {
  if (translations[lang]) {
    currentLanguage = lang;
    localStorage.setItem('krishi_lang', lang);
    document.documentElement.lang = lang;
    updatePageLanguage();
  }
}

function t(key) {
  return translations[currentLanguage][key] || translations['en'][key] || key;
}

function updatePageLanguage() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    el.setAttribute('placeholder', t(key));
  });

  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    el.setAttribute('title', t(key));
  });

  // Trigger custom event so reactive components update
  window.dispatchEvent(new CustomEvent('languageChanged', { detail: { language: currentLanguage } }));
}

window.I18n = {
  currentLanguage: () => currentLanguage,
  setLanguage,
  t,
  updatePageLanguage
};
