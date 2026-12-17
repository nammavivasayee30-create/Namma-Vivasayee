// App text added for: five languages, voice assistant, feedback & voice questions, e-Sevai forms, farm news,
// mandi prices, farmer dashboard, livestock care, agri entrepreneur registration and the 2026 schemes.
// English only here — Tamil, Hindi, Telugu and Kannada come from src/i18n/dict/<code>.json.
export const NEW = {
  en: {
    edit: "Edit", del: "Delete",
    // Languages
    appLanguages: "App languages", moreLanguages: "More languages (machine translation)", chooseLanguage: "Choose language",
    farmingPagesLang: "Farming and Book My Slot pages are shown in English or Tamil.",

    // Voice assistant (all pages)
    vaTitle: "Voice assistant", vaOpen: "Voice assistant — speak to move around the app", vaLead: "Tap the mic and say where you want to go or what you need.",
    vaListening: "Listening… speak now", vaHeard: "You said", vaOpening: "Opening {page}", vaNotUnderstood: "Sorry, I didn't catch that. Please try again.",
    vaAskingBot: "Asking Uzhavar Mitra…", vaTry: "Try saying", vaExamples: "“market prices”, “my farm”, “farm news”, “vaccination”, “apply for a scheme”",
    vaReadPage: "Read this page aloud", vaStopReading: "Stop reading", vaMic: "Speak", vaClose: "Close voice assistant",
    vaNoMic: "Voice input is not available on this device or browser.", vaDenied: "Microphone permission was not given.",
    vaGoogleVoice: "Voice: Google text-to-speech", vaDeviceVoice: "Voice: this device", listen: "Listen", stopListen: "Stop",
    vaNoVoice: "No voice is available for this language on this device. Connect to the internet to use the Google voice.",

    // Feedback & voice questions
    fbTab: "Feedback", fbTitle: "Feedback & questions", fbLead: "Tell us what works and what doesn't, or ask an expert by voice.",
    fbRate: "How is the app for you?", fbR1: "Very poor", fbR2: "Poor", fbR3: "Okay", fbR4: "Good", fbR5: "Excellent",
    fbCategory: "About", fbCatApp: "Using the app", fbCatContent: "Information shown", fbCatService: "A service or request", fbCatIdea: "A suggestion", fbCatOther: "Something else",
    fbMessage: "Your message", fbMessagePh: "Write here, or record your voice below", fbSend: "Send feedback", fbThanks: "Thank you! Your feedback has reached the Namma Vivasayee team.",
    fbNeedSomething: "Please choose a rating or write a message.", fbPage: "Page",
    vqTab: "Ask by voice", vqTitle: "Ask an expert by voice", vqLead: "Record your question in any language (up to 2 minutes). The agri desk listens and replies.",
    vqRecord: "Start recording", vqStop: "Stop recording", vqRecording: "Recording… {time}", vqPlay: "Play", vqPause: "Pause", vqAgain: "Record again", vqDelete: "Delete recording",
    vqTopic: "Topic", vqTopicPh: "For example: paddy leaf spots", vqSend: "Send voice question", vqSent: "Your voice question was sent. You'll see the reply under “My questions”.",
    vqNoRecorder: "Recording is not supported on this device or browser.", vqDenied: "Microphone permission was not given.", vqTooShort: "The recording is too short.",
    vqMine: "My questions", vqNone: "You haven't sent any voice questions yet.", vqWaiting: "Waiting for a reply", vqReplied: "Reply from the agri desk", vqListenReply: "Listen to the reply",
    vqSignIn: "Sign in to send a voice question and get a reply.", vqYourRecording: "Your recording",

    // e-Sevai forms (Uzhavan-style services)
    esTitle: "e-Sevai services", esLead: "Apply, book and report online — the services of the Uzhavan app, in your language.",
    esDisclaimer: "Requests go to the Namma Vivasayee agri desk, which follows up with the department for you. For government subsidies the desk helps you complete the official application; this form is not itself a government application.",
    esStart: "Fill the form", esSubmit: "Submit request", esSubmitted: "Request submitted. Your reference number is {id}.", esMine: "My requests", esNoRequests: "You have no requests yet.",
    esRef: "Reference", esOn: "Submitted on", esUpdated: "Updated", esStatus: "Status", esNote: "Note from the agri desk", esWithdraw: "Withdraw", esWithdrawn: "Withdrawn",
    esRequired: "Please fill this in.", esInvalid: "Please check this value.", esAttach: "Add photo", esChangePhoto: "Change photo", esUploading: "Uploading…",
    esSignIn: "Sign in to submit this form.", esAllServices: "All services", esFromUzhavan: "Uzhavan service", esVoiceFill: "Fill by voice", esVoiceFillHelp: "Tap the mic next to a box and speak the answer.",
    stSubmitted: "Submitted", stUnderReview: "Under review", stApproved: "Approved", stScheduled: "Scheduled", stCompleted: "Completed", stRejected: "Rejected", stWithdrawn: "Withdrawn",
    esDetails: "Details", esChoose: "Choose…",

    // Farm news
    nwTitle: "Farm news", nwLead: "Agriculture news only, in your language.", nwSource: "Source", nwRead: "Read full story", nwVia: "Headlines via Official Agri Portals; stories belong to their publishers.",
    nwOffline: "Live news appears when the app is connected to the Namma Vivasayee server.", nwNone: "No farm news right now. Please check again later.", nwUpdated: "Updated {time}",
    nwAll: "All news", nwRefresh: "Refresh", nwLang: "News language",

    // Mandi prices (Agmarknet)
    mdTitle: "Mandi prices", mdLead: "Daily wholesale prices from regulated markets across India.", mdState: "State", mdDistrict: "District", mdMarket: "Market",
    mdAllDistricts: "All districts", mdAllMarkets: "All markets", mdCommodity: "Commodity", mdVeg: "Vegetables", mdFruit: "Fruits", mdOther: "Other", mdAll: "All",
    mdArrival: "Arrival date", mdPerQtl: "₹ / quintal", mdPerKg: "₹ / kg", mdMin: "Min", mdMax: "Max", mdModal: "Modal", mdChange: "vs previous day",
    mdSource: "Source: Agmarknet, Government of India (data.gov.in).", mdSample: "Demo prices from sample data — these are not real market prices.",
    mdNone: "No prices for this selection yet.", mdTrend: "7-day trend", mdUnit: "Show prices", mdSearch: "Search commodity", mdLocalTab: "Uzhavar Sandhai & local markets",
    mdMandiTab: "Mandi prices (all India)", mdMarkets: "{n} markets", mdModalHelp: "Modal price = the price at which most of the produce was sold.",

    // Farmer dashboard
    fdTitle: "My Farm Dashboard", fdLead: "Your crops, prices, animals and requests at a glance.", fdWatch: "Prices I follow", fdChoose: "Choose vegetables and fruits",
    fdChooseHelp: "Pick up to 6. The chart compares their prices over the last 7 days.", fdWhere: "Market area", fdCompare: "7-day price comparison",
    fdAxis: "Average modal price, ₹ per kg", fdToday: "Today", fdWeekAgo: "7 days ago", fdChange: "7-day change", fdHigh: "Week high", fdLow: "Week low",
    fdBestMarket: "Best price today", fdTable: "Table", fdChart: "Chart", fdNoWatch: "You aren't following any prices yet.", fdEdit: "Change", fdDone: "Done",
    fdAnimals: "Vaccinations due", fdNoAnimals: "Add your animals to get vaccination reminders.", fdRequests: "My requests", fdCrops: "My crops", fdNoCrops: "Register a crop to track its days.",
    fdDaySince: "Day {n}", fdSince: "since sowing", fdCached: "Fast-loaded from Redis cache · refreshed every 15 minutes", fdUpdated: "Updated {time}",
    fdFarmerOnly: "The farm dashboard is for signed-in members.", fdOpen: "Open my farm dashboard", fdNoData: "No prices for this item in the chosen area this week.",
    fdDate: "Date", fdMax6: "You can follow up to 6 items.", fdApplications: "My scheme applications", fdWeather: "Weather",

    // Livestock
    lvTitle: "Livestock care", lvLead: "Vaccination schedules, deworming and farm care for cattle, buffalo, sheep, goats, poultry and pigs.",
    lvSchedule: "Vaccination schedule", lvDeworm: "Deworming", lvCare: "Farm care", lvHelp: "Help & programmes", lvMine: "My animals",
    lvDisease: "Disease", lvFirst: "First dose", lvBooster: "Booster", lvRepeat: "Repeat", lvWhen: "When", lvSourceLink: "Source", lvChecked: "Last checked {date}",
    lvVetFirst: "Your veterinarian's advice comes first. Schedules differ between sources; where they do, it is noted.",
    lvAdd: "Add animal", lvType: "Animal", lvCow: "Cow", lvBuffalo: "Buffalo", lvGoat: "Goat", lvSheep: "Sheep", lvPoultry: "Poultry (flock)", lvPig: "Pig",
    lvName: "Name or tag", lvTag: "Pashu Aadhaar ear-tag (12 digits)", lvBirth: "Date of birth (or hatch date)", lvSex: "Sex", lvFemale: "Female", lvMale: "Male", lvBreed: "Breed", lvCount: "Number of birds",
    lvRecord: "Record vaccination", lvVaccine: "Vaccine", lvGiven: "Date given", lvNextDue: "Next due", lvOverdue: "Overdue by {n} days", lvDueIn: "Due in {n} days", lvDueToday: "Due today",
    lvDone: "Done", lvHistory: "Vaccination history", lvDelete: "Remove animal", lvNoAnimals: "No animals added yet.", lvAgeDays: "{n} days old", lvAgeMonths: "{n} months old", lvAgeYears: "{n} years old",
    lvHelpline: "Veterinary helpline: 1962", lvDueSoon: "Due soon", lvNotYet: "Not due yet", lvVetAdvice: "As advised by the veterinarian",

    // Directory (officers, vets, FPOs, reservoirs)
    drTitle: "Contacts & information", drLead: "Agri officers, veterinary help, farmer producer organisations and reservoir levels.",
    drOfficers: "Agri officers & visit schedule", drVets: "Veterinary help", drFpo: "FPO products", drReservoirs: "Reservoir levels", drOrganic: "Organic sellers",
    drSample: "Sample entry", drSampleNote: "Sample entries — your admin team replaces them with the real list.", drAsOn: "As on {date}", drCall: "Call", drVisits: "Visit days",
    drLevel: "Water level", drStorage: "Storage", drInflow: "Inflow", drOutflow: "Outflow", drProducts: "Products", drNone: "Nothing listed for this district yet.",

    // Agri entrepreneur registration
    utEntrepreneur: "Agri Entrepreneur", entName: "Entrepreneur name", entNamePh: "Your full name", enterpriseName: "Enterprise name", enterpriseNamePh: "Registered business name",
    enterpriseType: "Type of enterprise", entStage: "Stage", entStageIdea: "Idea / planning", entStageNew: "Started (under 3 years)", entStageEst: "Established (3+ years)",
    entUdyam: "Udyam registration number", entGstOpt: "GST number", entWebsite: "Website or social media page", entDistrict: "District", entState: "State",
    entOffer: "Products or services you offer", entOfferPh: "For example: drone spraying, organic inputs, cold storage", entLogo: "Logo",
    etInput: "Agri-input dealer", etStartup: "Agri start-up / agritech", etFpo: "FPO / producer company", etProcessing: "Food processing", etHiring: "Custom hiring / machinery service",
    etLivestock: "Dairy / poultry / fishery unit", etOrganic: "Organic produce", etNursery: "Nursery / horticulture", etExport: "Export / trading", etOther: "Other",
    nvEntId: "Namma Vivasayee Entrepreneur ID", errEntIdReq: "Entrepreneur ID is required", errEntIdFmt: "Format: AE-040010", errEnterpriseReq: "Enterprise name is required",
    errUdyam: "Udyam number looks like UDYAM-TN-00-0000000", errStateReq: "State is required", errDistrictReq: "District is required", errTypeReq: "Choose the type of enterprise",
    entNewTag: "New: Agri entrepreneur registration", entBenefits: "Get a verified Entrepreneur ID, list your products and services, and reach farmers across Tamil Nadu.",

    // Schemes (2026 update)
    schCentral: "Central government", schState: "Tamil Nadu government", schAll: "All schemes", schBenefit: "Benefit", schCheck: "Check before applying",
    schChecked: "Information checked on {date}", schSources: "Sources", schSearch: "Search schemes", schUpdated: "Updated with the latest central and state schemes",

    // Hub / dashboard additions
    mServices: "e-Sevai services", mServicesD: "Apply, book and report like the Uzhavan app", mLivestock: "Livestock care", mLivestockD: "Vaccination schedules and my animals",
    mFoods: "Millets, nuts & sprouts", mFoodsD: "Nutrition, seasons and how to sprout safely",
    fsTitle: "Millets, nuts & sprouts", fsLead: "Know these healthy foods: what they give you, when to grow them in Tamil Nadu and how to sprout them safely.",
    fsWidget: "Know your millets, nuts & sprouts", fsOpen: "Open the guide", fsPer100: "per 100 g",
    mNews: "Farm news", mNewsD: "Agriculture news in your language", mMandi: "Mandi prices", mMandiD: "State, district and market prices",
    mFarm: "My Farm Dashboard", mFarmD: "7-day price chart and reminders", mDirectory: "Contacts & information", mDirectoryD: "Officers, vets, FPOs, reservoirs",
    newsOnDash: "Farm news", seeAllNews: "All farm news",

    // Administrator reviews: Trending posts, promotions, Book My Slot requests
    promoSentForReview: "Sent for review. Your offer appears on the Promotions page once Namma Vivasayee approves it.",
    promoInReview: "Waiting for review", promoNotApproved: "Not approved", promoOfficial: "Official Namma Vivasayee offer", promoWatchVideo: "Watch the video",
    bkRequest: "Request a slot", bkHint: "Choose a date and time; Namma Vivasayee confirms it by email.",
    bkTitle: "Request a slot", bkLead: "Choose a centre, date and time. Namma Vivasayee checks with the centre and emails you when it is confirmed or declined.",
    bkCentre: "Centre", bkAnyCentre: "Any centre near me", bkDate: "Date", bkTime: "Time", bkChooseTime: "Choose a time",
    bkNotes: "Notes (optional)", bkSend: "Send request", bkSending: "Sending…", bkPickDateTime: "Please choose a date and a time.",
    bkSent: "Request {id} sent. We will email {email} when it is confirmed or declined.",
    bkYours: "Your recent requests for this service", bkPending: "Waiting", bkAccepted: "Confirmed", bkRejected: "Not confirmed",
  },
  ta: {
    drTitle: "தொடர்புகள் & தகவல்",
    drLead: "வேளாண் அலுவலர்கள், கால்நடை மருத்துவ உதவி, உழவர் உற்பத்தியாளர் அமைப்புகள் மற்றும் அணைகளின் நீர்மட்டம்.",
    drOfficers: "வேளாண் அலுவலர்கள் & வருகை நாள்",
    drVets: "கால்நடை மருத்துவம்",
    drFpo: "உழவர் உற்பத்தியாளர் (FPO)",
    drReservoirs: "அணை நீர்மட்டம்",
    drOrganic: "இயற்கை அங்காடிகள்",
    drSample: "மாதிரி பதிவு",
    drSampleNote: "மாதிரி தகவல்கள் — நேரலை அரசு தரவுத்தளத்துடன் இணைக்கப்பட்டுள்ளது.",
    drAsOn: "{date} நிலவரப்படி",
    drCall: "அழைக்க",
    drVisits: "வருகை நாட்கள்",
    drLevel: "நீர்மட்டம்",
    drStorage: "கொள்ளளவு",
    drInflow: "நீர்வரத்து",
    drOutflow: "வெளியேற்றம்",
    drProducts: "பொருட்கள்",
    drNone: "இந்த மாவட்டத்திற்கு தகவல்கள் எதுவும் இல்லை.",
    uattTitle: "உழவர் அலுவலர் தொடர்பு (UATT 2.0)",
    uattLead: "நம்ம விவசாயீ — நேரலை வேளாண்மை அலுவலர் தகவல்",
    uattDistrict: "மாவட்டம்",
    uattBlock: "வட்டாரம்",
    uattVillage: "கிராமம்",
    uattFind: "அலுவலர்களை காண்க",
    uattSearching: "தேடுகிறது...",
    uattVilInfo: "கிராம விவரம்",
    uattNextVisit: "அடுத்த திட்டமிடப்பட்ட வருகை",
    uattLoc: "இடம்",
    uattHq: "தலைமையிடம்",
    uattAaoBadge: "கிராமப் பொறுப்பு அலுவலர்",
    uattCall: "அழைக்க",
    uattNoOfficer: "இந்த கிராமத்திற்கான அலுவலர் தகவல் இன்னும் தளத்தில் பதிவு செய்யப்படவில்லை.",
    uattBlockOfficers: "வட்டார வேளாண்மை அலுவலர்கள்",
  },
};
