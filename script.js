const STORAGE_KEYS = {
  theme: 'sume_theme',
  language: 'sume_lang',
  seeded: 'sume_seeded',
  surveys: 'sume_surveys',
  suggestions: 'sume_suggestions',
  supporters: 'sume_supporters',
  contacts: 'sume_contacts',
  adminSession: 'sume_admin_session',
};

const SURVEY_MAP_CENTER = [36.7538, 3.0588];
const ADMIN_HOTSPOT_RADIUS_KM = 0.5;
const NOMINATIM_REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse';

let currentLanguage = 'en';
const surveyMapState = {
  map: null,
  markers: [],
  selectedPoints: [],
  isUnavailable: false,
  reverseQueue: Promise.resolve(),
  lastReverseLookupAt: 0,
};
const adminHotspotMapState = {
  map: null,
  pointLayer: null,
  hotspotLayer: null,
  hasFitBounds: false,
  isUnavailable: false,
};
const TRANSLATIONS = {
  en: {
    'common.brandCaption': 'brand new day',
    'common.theme': 'Theme',
    'common.other': 'Other',
    'common.none': 'No signal yet',
    'nav.menu': 'Menu',
    'nav.language': 'Language',
    'nav.systemLanguage': 'Device language',
    'footer.socials': 'SUME on social media',
    'nav.home': 'Home',
    'nav.models': 'Models',
    'nav.survey': 'Survey',
    'nav.contact': 'Contact',
    'nav.about': 'About',
    'nav.community': 'Community',
    'nav.supportAction': 'Support Us',
    'nav.admin': 'Admin',
    'footer.badge': 'SUME',
    'footer.title': 'Brand new day for urban mobility.',
    'footer.text': 'A cleaner, calmer, and more approachable electric-bike future for Algerian cities.',
    'footer.note': 'Built for the next ride, not just the next page.',
    'footer.contactLabel': 'Contact',
    'footer.instagram': 'Instagram',
    'footer.tiktok': 'TikTok',
    'footer.facebook': 'Facebook',
    'footer.linkedin': 'LinkedIn',
    'messages.surveySaved': 'Survey response recorded.',
    'messages.communitySaved': 'Your idea was added to the SUME board.',
    'messages.supportSaved': 'Support inquiry received.',
    'messages.contactSaved': 'Message received.',
    'messages.adminLoginSuccess': 'Admin access granted.',
    'messages.adminLoginError': 'Incorrect credentials. Use the prototype login shown on the page.',
    'messages.adminLogout': 'Admin session closed.',
    'messages.mapPointTooClose': 'Choose a point outside the 0.5 km radius.',
    'community.boardCountTemplate': '{count} ideas on the board',
    'admin.empty': 'No entries yet.',
    'admin.insightMost': 'Most wanted',
    'admin.insightLeast': 'Less requested',
    'admin.insightPreference': 'Bike preference',
    'admin.insightFallback': 'Not enough survey data yet',
    'admin.mapLabel': 'Demand map',
    'admin.mapTitle': 'Most chosen places within a 0.5 km radius.',
    'admin.mapText': 'This map groups rider-selected points into hotspots when they fall within 500 meters of each other.',
    'admin.mapZones': 'Hotspot zones',
    'admin.mapVotes': 'Mapped picks',
    'admin.mapPeak': 'Strongest zone',
    'admin.mapPeakNone': 'No hotspot yet',
    'admin.mapEmpty': 'No mapped survey points yet.',
    'admin.mapUnavailable': 'The admin hotspot map could not load right now.',
    'admin.hotspotName': 'Hotspot {index}',
    'admin.hotspotCount': '{count} picks',
    'admin.hotspotRadius': '0.5 km radius',
    'admin.placesLabel': 'Places',
    'admin.hotspotPlacesNone': 'No named place yet',
    'home.badge': 'Future urban mobility',
    'models.badge': 'Our models',
    'models.title': 'Three ways to cross Algiers.',
    'models.text': 'Each model follows the SUME visual system: deep night backdrop, soft contours, cyan details, and product images brought to the front.',
    'models.classicoSubtitle': 'The classic bike',
    'models.electroSubtitle': 'The electric bike',
    'models.glideSubtitle': 'The e-scooter',
    'models.classicoText': 'Timeless design, built for everyday rides across Algiers.',
    'models.electroText': 'Effortless power, smart design. Built for the city, made for everyone.',
    'models.glideText': 'Compact, agile, and built for the city streets.',
    'models.maxSpeed': 'Max speed',
    'models.battery': 'Battery',
    'models.range': 'Range',
    'models.ideal': 'Ideal for',
    'models.dailyTrips': 'daily trips',
    'models.longDistances': 'long distances',
    'models.shortTrips': 'short trips',
    'models.frontView': 'Front view',
    'models.rearView': 'Rear view',
    'models.threeQuarterView': 'Three-quarter view',
    'home.slogan': 'SUME — Shaping the Future of Urban Mobility',
    'home.text': 'Thoughtful electric bikes and a simple rider app for cleaner, calmer movement across Algerian cities.',
    'home.cta': 'Take the survey',
    'home.secondary': 'About SUME',
    'home.extraBasketTitle': 'Front basket',
    'home.extraBasketText': 'Quick-access space for bags, groceries, and daily carry items.',
    'home.extraSeatTitle': 'Baby seat',
    'home.extraSeatText': 'A stable rear child seat for short family trips in the city.',
    'home.extraDeckTitle': 'Storage deck',
    'home.extraDeckText': 'A rear platform built for parcels, backpacks, and everyday cargo.',
    'home.extraBatteryTitle': 'Battery',
    'home.extraBatteryText': 'Integrated electric assist for longer urban rides with less effort.',
    'home.heroPill1': 'Basket + baby seat',
    'home.heroPill2': 'Classico or electro',
    'home.heroPill3': 'Built for Algerian streets',
    'home.compareLabel': 'Bike lineup',
    'home.compareTitle': 'Compare the SUME bike lineup.',
    'home.compareText': 'Move between calm everyday riding, electric support, and compact utility carry using one shared design language.',
    'home.classicoTitle': 'Classico',
    'home.electroTitle': 'Electro',
    'survey.mapTitle': 'Map your ideal SUME points',
    'survey.mapText': 'Tap the map to mark useful pickup points, routes, or destinations around Algiers.',
    'survey.mapHint': 'Keep it simple: add only the points that matter most to your daily movement.',
    'survey.mapCountLabel': 'Selected points',
    'survey.mapClear': 'Clear markers',
    'survey.mapEmpty': 'No map points selected yet.',
    'survey.mapPointTemplate': 'Point {index}',
    'survey.mapUnavailable': 'The map could not load right now.',
    'survey.mapLocating': 'Looking up area...',
    'survey.unknownPlace': 'Unknown',
    'survey.geocodingStatus': 'Finishing place lookup for your selected points...',
    'survey.submittedLabel': 'Latest submission',
    'survey.submittedTitle': 'Saved map points',
    'survey.submittedText': 'These points were saved with the most recent survey response.',
    'survey.submittedEmpty': 'No map points were submitted with the latest response.',
    'survey.topAreasLabel': 'Top areas',
    'survey.topAreasText': 'Most selected places across saved survey responses.',
    'survey.topAreasEmpty': 'Top areas will appear after the first named map selections are saved.',
    'survey.topAreaTemplate': '{place}: {count}',
    'survey.landmark.metro': 'Metro station',
    'survey.landmark.bus': 'Bus stop',
    'survey.landmark.tram': 'Tramway stop',
    'survey.landmark.train': 'Train station',
    'survey.landmark.university': 'University',
    'survey.landmark.important': 'Important location',
    'survey.betaHint': 'Get early access to the first SUME rider experience and share feedback before launch.',
    'survey.updatesHint': 'Receive launch news, pilot-city updates, and progress notes from the team.',
  },
  fr: {},
  ar: {},
};

Object.assign(TRANSLATIONS.fr, {
  'common.brandCaption': 'brand new day',
  'common.theme': 'Theme',
  'common.other': 'Autre',
  'common.none': 'Aucun signal pour le moment',
  'nav.menu': 'Menu',
  'nav.language': 'Langue',
  'nav.systemLanguage': 'Langue de l’appareil',
  'footer.socials': 'SUME sur les réseaux sociaux',
  'nav.home': 'Accueil',
  'nav.models': 'Modeles',
  'nav.survey': 'Sondage',
  'nav.contact': 'Contact',
  'nav.about': 'A propos',
  'nav.community': 'Communaute',
  'nav.supportAction': 'Nous soutenir',
  'nav.admin': 'Admin',
  'footer.badge': 'SUME',
  'footer.title': 'Brand new day pour la mobilite urbaine.',
  'footer.text': 'Un avenir e-bike plus propre, plus calme et plus accessible pour les villes algeriennes.',
  'footer.note': 'Concu pour le prochain trajet, pas seulement pour la prochaine page.',
  'footer.contactLabel': 'Contact',
  'footer.instagram': 'Instagram',
  'footer.tiktok': 'TikTok',
  'footer.facebook': 'Facebook',
  'footer.linkedin': 'LinkedIn',
  'messages.surveySaved': 'La reponse au sondage a ete recue.',
  'messages.communitySaved': 'Votre idee a ete ajoutee au tableau SUME.',
  'messages.supportSaved': 'La demande de soutien a ete recue.',
  'messages.contactSaved': 'Le message a ete recu.',
  'messages.adminLoginSuccess': 'Acces administrateur autorise.',
  'messages.adminLoginError': 'Identifiants incorrects. Utilisez les informations du prototype affichees sur la page.',
  'messages.adminLogout': 'Session administrateur fermee.',
  'messages.mapPointTooClose': 'Choisissez un point en dehors du rayon de 0,5 km.',
  'community.boardCountTemplate': '{count} idees sur le tableau',
  'admin.empty': 'Aucune entree pour le moment.',
  'admin.insightMost': 'Le plus demande',
  'admin.insightLeast': 'Le moins demande',
  'admin.insightPreference': 'Preference velo',
  'admin.insightFallback': "Pas encore assez de donnees d'enquete",

  'home.badge': 'Mobilite urbaine',
  'models.badge': 'Nos modeles',
  'models.title': 'Trois facons de traverser Alger.',
  'models.text': 'Chaque modele reprend la direction visuelle SUME : fond nocturne profond, contours doux, details cyan et images produit mises au premier plan.',
  'models.classicoSubtitle': 'Le velo classique',
  'models.electroSubtitle': 'Le velo electrique',
  'models.glideSubtitle': 'La trottinette electrique',
  'models.classicoText': 'Design intemporel, pense pour les trajets quotidiens a Alger.',
  'models.electroText': 'Puissance simple, design intelligent. Pense pour la ville, fait pour tous.',
  'models.glideText': 'Compacte, agile, et faite pour les rues de la ville.',
  'models.maxSpeed': 'Vitesse max',
  'models.battery': 'Batterie',
  'models.range': 'Autonomie',
  'models.ideal': 'Ideal pour',
  'models.dailyTrips': 'trajets quotidiens',
  'models.longDistances': 'longues distances',
  'models.shortTrips': 'courts trajets',
  'models.frontView': 'Vue avant',
  'models.rearView': 'Vue arriere',
  'models.threeQuarterView': 'Vue trois-quarts',
  'home.slogan': 'SUME - Faconner l avenir de la mobilite urbaine',
  'home.text': 'Des e-bikes bien penses et une application simple pour des trajets plus propres et plus fluides dans les villes algeriennes.',
  'home.cta': 'Repondre au sondage',
  'home.secondary': 'A propos de SUME',
  'home.metric1': 'Niveau de batterie',
  'home.metric2Value': 'Kit cargo',
  'home.metric2': 'Panier avant + plateforme arriere',
  'home.metric3Label': 'Autonomie',
  'home.metric3Value': '72 km',
  'home.metric4Label': 'Mode trajet',
  'home.metric4': 'Glisse urbaine',
  'home.conceptLabel': 'Le concept',
  'home.conceptTitle': 'Un seul velo SUME, plusieurs vies urbaines.',
  'home.conceptText': 'Passez des trajets domicile-travail aux courses, a l ecole et aux petits deplacements avec des extras modulaires et un profil de ride connecte.',
  'home.conceptCard1Title': 'Extras modulaires',
  'home.conceptCard1Text': 'Paniers avant, plateformes arriere et modules famille reunis sur une seule plateforme.',
  'home.conceptCard2Title': 'Ride urbain intelligent',
  'home.conceptCard2Text': 'Reservez, deverrouillez et gerez votre trajet depuis une application de mobilite claire et simple.',
  'home.conceptCard3Title': 'Construit avec le terrain',
  'home.conceptCard3Text': 'SUME evolue avec les sondages, les suggestions et les retours locaux venus d Algerie.',
  'home.statsLabel': 'Signaux en direct',
  'home.statsTitle': 'L interet continue de dessiner le deploiement SUME.',
  'home.stats1Label': 'Velos soutenus',
  'home.stats2Label': 'Participants au sondage',
  'home.stats3Label': 'Soutiens',
  'home.appLabel': 'Application SUME',
  'home.appTitle': 'Un controle simple pour chaque trajet.',
  'home.appText': 'Reservez, deverrouillez et adaptez votre configuration depuis une interface nette et rapide.',
  'home.playSmall': 'DISPONIBLE SUR',
  'home.playStore': 'Google Play',
  'home.appleSmall': 'TELECHARGER SUR',
  'home.appStore': 'App Store',
  'home.appCard1Label': 'Trajet le plus proche',
  'home.appCard1Text': 'Batterie 91% - Centre-ville',
  'home.appCard2Label': 'Configuration choisie',
  'home.appCard2Text': 'Panier + plateforme cargo',
  'home.contactLabel': 'Contacter SUME',
  'home.contactTitle': 'Pret a parler d une mobilite urbaine plus propre ?',
  'home.contactText': 'Ecrivez-nous pour des villes pilotes, des campus, des partenariats ou un premier soutien.',
  'home.social1': 'Communaute',
  'home.social2': 'Soutien',
  'home.social3': 'Instagram',
  'home.heroPill1': 'Panier + siege bebe',
  'home.heroPill2': 'Classico ou electro',
  'home.heroPill3': 'Pense pour les rues algeriennes',
  'home.compareLabel': 'Gamme velo',
  'home.compareTitle': 'Comparez la gamme velo SUME.',
  'home.compareText': 'Passez d un ride quotidien calme a une assistance electrique ou a une version utilitaire compacte avec un langage produit commun.',
  'home.classicoTitle': 'Classico',
  'home.electroTitle': 'Electro',
  'home.extraBasketTitle': 'Panier avant',
  'home.extraBasketText': 'Un espace facile d acces pour les sacs, les courses et les objets du quotidien.',
  'home.extraSeatTitle': 'Siege bebe',
  'home.extraSeatText': 'Un siege enfant stable a l arriere pour les petits trajets en ville.',
  'home.extraDeckTitle': 'Plateforme arriere',
  'home.extraDeckText': 'Une plateforme utile pour les colis, les sacs a dos et la charge du quotidien.',
  'home.extraBatteryTitle': 'Batterie',
  'home.extraBatteryText': 'Une assistance electrique integree pour les trajets urbains plus longs avec moins d effort.',

  'survey.badge': 'Sondage riders',
  'survey.title': 'Aidez a adapter SUME au marche algerien.',
  'survey.text': 'Nous recueillons les vrais besoins riders sur le prix, les extras, les habitudes et la place que SUME peut prendre dans le quotidien.',
  'survey.savedLabel': 'Reponses enregistrees',
  'survey.storageLabel': 'Mode de stockage',
  'survey.storageValue': 'Prototype local',
  'survey.formLabel': 'Profil rider',
  'survey.formTitle': 'Completer le sondage SUME',
  'survey.section1': 'Infos personnelles',
  'survey.section2': 'Questions startup',
  'survey.section3': 'Rester connecte',
  'survey.nameLabel': 'Nom complet',
  'survey.namePlaceholder': 'Votre nom',
  'survey.emailLabel': 'Email',
  'survey.emailPlaceholder': 'nom@email.com',
  'survey.categoryLabel': 'Categorie',
  'survey.categoryDefault': 'Choisir une categorie',
  'survey.category.student': 'Etudiant',
  'survey.category.worker': 'Travailleur',
  'survey.category.retired': 'Retraite',
  'survey.category.freelancer': 'Freelance',
  'survey.category.other': 'Autre',
  'survey.ageLabel': 'Age',
  'survey.ageDefault': 'Choisir une tranche d age',
  'survey.age.under18': 'Moins de 18 ans',
  'survey.age.18to24': '18 a 24 ans',
  'survey.age.25to34': '25 a 34 ans',
  'survey.age.35to49': '35 a 49 ans',
  'survey.age.50plus': '50 ans et plus',
  'survey.frequencyLabel': 'A quelle frequence utilisez-vous un velo ?',
  'survey.frequencyDefault': 'Choisir une frequence',
  'survey.frequency.daily': 'Quotidiennement',
  'survey.frequency.weekly': 'Chaque semaine',
  'survey.frequency.monthly': 'Chaque mois',
  'survey.frequency.never': 'Jamais',
  'survey.priceLabel': 'Combien paieriez-vous pour un trajet ?',
  'survey.priceDefault': 'Choisir une fourchette de prix',
  'survey.price.100to200': '100 a 200 DZD',
  'survey.price.200to400': '200 a 400 DZD',
  'survey.price.400to700': '400 a 700 DZD',
  'survey.price.700plus': '700 DZD et plus',
  'survey.preferenceLabel': 'Quel type de velo prefereriez-vous ?',
  'survey.pref.electric': 'Electrique',
  'survey.pref.classic': 'Classique',
  'survey.pref.both': 'Les deux',
  'survey.equipmentLabel': 'Quels extras vous seraient utiles ?',
  'survey.equipment.baby': 'Siege bebe',
  'survey.equipment.storage': 'Plateforme de rangement',
  'survey.equipment.basket': 'Panier avant',
  'survey.otherLabel': 'Autre equipement',
  'survey.otherPlaceholder': 'Dites-nous ce qu il vous faut',
  'survey.useLabel': 'Quel serait votre usage principal ?',
  'survey.useDefault': 'Choisir un cas d usage',
  'survey.use.work': 'Travail',
  'survey.use.school': 'Ecole',
  'survey.use.fitness': 'Fitness',
  'survey.use.other': 'Autre',
  'survey.replaceLabel': 'SUME remplacerait-il les transports publics pour vous ?',
  'survey.replaceDefault': 'Choisir une reponse',
  'survey.replace.full': 'Oui, completement',
  'survey.replace.partial': 'Oui, partiellement',
  'survey.replace.depends': 'Peut-etre, selon les conditions',
  'survey.replace.no': 'Non',
  'survey.suggestionLabel': 'Que devrait encore ajouter SUME ?',
  'survey.suggestionPlaceholder': 'Partagez une suggestion ou une inquietude',
  'survey.mapTitle': 'Placez vos points SUME ideaux',
  'survey.mapText': 'Touchez la carte pour marquer des points utiles, des trajets ou des destinations dans Alger.',
  'survey.mapHint': 'Restez simple : ajoutez seulement les points qui comptent vraiment dans votre quotidien.',
  'survey.mapCountLabel': 'Points selectionnes',
  'survey.mapClear': 'Effacer les marqueurs',
  'survey.mapEmpty': 'Aucun point de carte selectionne pour le moment.',
  'survey.mapPointTemplate': 'Point {index}',
  'survey.mapUnavailable': 'La carte ne peut pas se charger pour le moment.',
  'survey.mapLocating': 'Recherche de la zone...',
  'survey.unknownPlace': 'Inconnu',
  'survey.geocodingStatus': 'Finalisation de l identification des lieux selectionnes...',
  'survey.submittedLabel': 'Derniere reponse',
  'survey.submittedTitle': 'Points de carte enregistres',
  'survey.submittedText': 'Ces points ont ete enregistres avec la reponse la plus recente.',
  'survey.submittedEmpty': 'Aucun point de carte n a ete enregistre avec la derniere reponse.',
  'survey.topAreasLabel': 'Zones les plus choisies',
  'survey.topAreasText': 'Les lieux les plus selectionnes dans les reponses enregistrees.',
  'survey.topAreasEmpty': 'Les zones apparaitront apres les premieres selections de lieux nommes.',
  'survey.topAreaTemplate': '{place} : {count}',
  'survey.landmark.metro': 'Station de metro',
  'survey.landmark.bus': 'Arret de bus',
  'survey.landmark.tram': 'Arret de tramway',
  'survey.landmark.train': 'Gare',
  'survey.landmark.university': 'Universite',
  'survey.landmark.important': 'Lieu important',
  'survey.beta': 'Devenir beta testeur',
  'survey.updates': 'Recevoir les mises a jour par email',
  'survey.betaHint': 'Essayez la premiere experience rider SUME et partagez votre retour avant le lancement.',
  'survey.updatesHint': 'Recevez les nouvelles du lancement, les villes pilotes et les etapes du projet par email.',
  'survey.submit': 'Envoyer la reponse',
  'survey.reset': 'Reinitialiser',
  'survey.sideLabel': 'Comment SUME utilise cela',
  'survey.sideTitle': 'Pourquoi ces reponses comptent',
  'survey.sideItem1': 'Le retour sur les prix nous aide a construire une offre adaptee au marche algerien.',
  'survey.sideItem2': 'Le type de velo et les extras montrent quel materiel compte le plus.',
  'survey.sideItem3': 'Les habitudes d usage nous aident a choisir les premieres zones de lancement.',
  'survey.idleStatus': 'Pret a capter le prochain signal rider.',
});

Object.assign(TRANSLATIONS.fr, {
  'about.badge': 'A propos de SUME',
  'about.title': 'SUME construit un brand new day pour les deplacements urbains.',
  'about.text': 'Une mobilite electrique claire, durable et prete pour la ville, pensee pour la vie reelle en Algerie.',
  'about.originLabel': 'Nom et inspiration',
  'about.originTitle': 'SUME est inspire du mot japonais "yume".',
  'about.originText': 'Yume signifie reve. SUME prend cette inspiration et la transforme en une marque de mobilite moderne, pratique et plus confortable au quotidien.',
  'about.systemLabel': 'Le systeme',
  'about.systemTitle': 'Une plateforme electrique, plusieurs usages urbains.',
  'about.systemText': 'SUME combine des e-bikes intelligents, des extras modulaires et une application simple pour s adapter au travail, a l ecole, aux courses et aux deplacements urbains.',
  'about.card1Title': 'Design calme',
  'about.card1Text': 'Une identite claire et rassurante inspiree du mouvement fluide et des usages quotidiens.',
  'about.card2Title': 'Croissance guidee par la communaute',
  'about.card2Text': 'Les reponses, suggestions et retours locaux guident les prix, les stations et les equipements.',
  'about.card3Title': 'Pense pour l Algerie',
  'about.card3Text': 'SUME se dessine autour des habitudes locales, des villes et des besoins pratiques du quotidien.',
  'about.ctaLabel': 'Rejoindre le brand new day',
  'about.ctaTitle': 'Aidez a dessiner le lancement de SUME.',
  'about.ctaPrimary': 'Partager votre avis',
  'about.ctaSecondary': 'Poser une question ou suggerer',

  'community.badge': 'Communaute',
  'community.title': 'Les idees et les questions rendent SUME plus net.',
  'community.text': 'Partagez ce qui devrait exister, ce qui doit s ameliorer et ce dont les riders en Algerie ont vraiment besoin.',
  'community.formLabel': 'Soumettre une idee',
  'community.formTitle': 'Dites-nous ce qui rendrait SUME meilleur.',
  'community.nameLabel': 'Votre nom',
  'community.namePlaceholder': 'Nom',
  'community.topicLabel': 'Sujet',
  'community.topicPlaceholder': 'Exemple : emplacement des stations',
  'community.messageLabel': 'Suggestion',
  'community.messagePlaceholder': 'Partagez votre idee',
  'community.submit': 'Ajouter au tableau',
  'community.guideLabel': 'Ce qui aide le plus',
  'community.guideTitle': 'Le feedback utile pour SUME.',
  'community.guide1': 'Ou les velos et les stations devraient commencer',
  'community.guide2': 'Quels extras comptent pour la famille, l ecole et les courses',
  'community.guide3': 'Ce que l application devrait simplifier pour les riders',
  'community.idleStatus': 'Le tableau est pret pour votre prochaine suggestion.',
  'community.boardLabel': 'Tableau communautaire',
  'community.boardTitle': 'Dernieres suggestions',
  'community.boardText': 'Les idees de la communaute apparaissent ici en temps reel.',
  'community.qaLabel': 'Q&A',
  'community.qaTitle': 'Reponses rapides sur SUME.',
  'community.qa1Q': 'SUME proposera-t-il seulement des velos electriques ?',
  'community.qa1A': 'Le focus actuel est sur les velos electriques, mais le retour des riders aidera a definir jusqu ou l offre peut s etendre.',
  'community.qa2Q': 'SUME sera-t-il adapte aux villes algeriennes ?',
  'community.qa2A': 'Oui. Les prix, les zones de lancement et les fonctionnalites sont penses autour des habitudes et des conditions des villes algeriennes.',
  'community.qa3Q': 'Puis-je aider avant le lancement ?',
  'community.qa3A': 'Oui. Vous pouvez repondre au sondage, proposer des idees ici ou enregistrer votre soutien et votre interet beta via le site.',

  'support.badge': 'Soutenir SUME',
  'support.title': 'Aidez a financer une nouvelle facon plus propre et plus accessible de bouger en ville.',
  'support.text': 'Nous cherchons des premiers croyants, des partenaires pilotes et des soutiens strategiques pour faire passer SUME du concept au terrain.',
  'support.tier1Title': 'Premier soutien',
  'support.tier1Text': 'Pour les personnes qui veulent soutenir l idee, suivre les progres et aider a valider la demande.',
  'support.tier2Title': 'Partenaire pilote',
  'support.tier2Text': 'Pour les campus, employeurs et operateurs locaux qui souhaitent tester SUME en conditions reelles.',
  'support.tier3Title': 'Allie strategique',
  'support.tier3Text': 'Pour les investisseurs, sponsors et institutions qui veulent soutenir une mobilite urbaine tournee vers l avenir.',
  'support.formLabel': 'Contact financement',
  'support.formTitle': 'Dites-nous comment vous souhaitez soutenir le projet.',
  'support.nameLabel': 'Nom complet',
  'support.namePlaceholder': 'Votre nom',
  'support.emailLabel': 'Email',
  'support.emailPlaceholder': 'nom@email.com',
  'support.typeLabel': 'Type de soutien',
  'support.typeDefault': 'Choisir un type de soutien',
  'support.type.angel': 'Premier soutien',
  'support.type.partner': 'Partenaire pilote',
  'support.type.pilot': 'Allie strategique',
  'support.messageLabel': 'Comment pouvez-vous aider ?',
  'support.messagePlaceholder': 'Partagez votre idee de soutien',
  'support.submit': 'Envoyer la demande',
  'support.directLabel': 'Contact direct',
  'support.directTitle': "Besoin d'ecrire tout de suite a l'equipe ?",
  'support.idleStatus': 'Les demandes de soutien sont pretes a etre traitees par l equipe SUME.',

  'contact.badge': 'Contact',
  'contact.title': 'Contactez l equipe SUME pour les pilotes, la presse, les partenariats ou les questions produit.',
  'contact.text': 'Que vous representiez une ville, une entreprise, un campus ou une communaute de riders, nous serions ravis de voir ou SUME peut ameliorer les trajets urbains.',
  'contact.card1Title': 'Email',
  'contact.card2Title': 'Telephone',
  'contact.card3Title': 'Hub pilote',
  'contact.card3Text': 'District innovation Alger, sur rendez-vous',
  'contact.formLabel': 'Envoyer un message',
  'contact.formTitle': 'Nous dirigerons votre demande vers la bonne personne.',
  'contact.nameLabel': 'Nom',
  'contact.namePlaceholder': 'Votre nom',
  'contact.emailLabel': 'Email',
  'contact.emailPlaceholder': 'nom@email.com',
  'contact.companyLabel': 'Entreprise ou organisation',
  'contact.companyPlaceholder': 'Optionnel',
  'contact.messageLabel': 'Message',
  'contact.messagePlaceholder': 'Dites-nous comment nous pouvons aider',
  'contact.submit': 'Envoyer le message',
  'contact.quickLabel': 'Acces rapides',
  'contact.quickTitle': 'Routes utiles vers le prototype.',
  'contact.quick1': 'Partager un retour rider dans le sondage',
  'contact.quick2': 'Contribuer avec des suggestions produit',
  'contact.quick3': 'Discuter financement ou soutien pilote',
  'contact.idleStatus': 'Les messages sont prets a etre diriges vers la bonne equipe SUME.',

  'admin.badge': 'Admin',
  'admin.title': 'Vue admin SUME et lecture rapide de la demande riders.',
  'admin.text': 'Connectez-vous pour consulter les reponses au sondage, les leads de soutien, les suggestions communautaires et ce que les gens demandent le plus.',
  'admin.loginLabel': 'Connexion fictive',
  'admin.loginTitle': 'Acceder au tableau de bord SUME',
  'admin.emailLabel': 'Email',
  'admin.passwordLabel': 'Mot de passe',
  'admin.note': 'Aucun identifiant administrateur par défaut n’est fourni.',
  'admin.submit': 'Se connecter',
  'admin.dashboardLabel': 'Tableau de bord',
  'admin.dashboardTitle': 'Activite SUME capturee',
  'admin.logout': 'Se deconnecter',
  'admin.metric1': 'Reponses au sondage',
  'admin.metric2': 'Leads de soutien',
  'admin.metric3': 'Idees communautaires',
  'admin.insightLabel': 'Demande riders',
  'admin.insightTitle': 'Ce que les riders veulent le plus et le moins.',
  'admin.mapLabel': 'Carte de demande',
  'admin.mapTitle': 'Les lieux les plus choisis dans un rayon de 0,5 km.',
  'admin.mapText': 'Cette carte regroupe les points choisis par les riders en hotspots quand ils tombent dans un rayon de 500 metres.',
  'admin.mapZones': 'Zones hotspot',
  'admin.mapVotes': 'Points cartographies',
  'admin.mapPeak': 'Zone la plus forte',
  'admin.mapPeakNone': 'Aucun hotspot pour le moment',
  'admin.mapEmpty': 'Aucun point cartographie dans les sondages pour le moment.',
  'admin.mapUnavailable': 'La carte hotspot admin ne peut pas se charger pour le moment.',
  'admin.hotspotName': 'Hotspot {index}',
  'admin.hotspotCount': '{count} choix',
  'admin.hotspotRadius': 'Rayon de 0,5 km',
  'admin.placesLabel': 'Lieux',
  'admin.hotspotPlacesNone': 'Aucun lieu nomme pour le moment',
  'admin.responsesLabel': 'Reponses',
  'admin.responsesTitle': 'Soumissions du sondage',
  'admin.supportersLabel': 'Soutiens',
  'admin.supportersTitle': 'Leads financement et partenariats',
  'admin.ideasLabel': 'Idees',
  'admin.ideasTitle': 'Flux des suggestions communautaires',
});

Object.assign(TRANSLATIONS.ar, {
  'common.brandCaption': 'brand new day',
  'common.theme': 'المظهر',
  'common.other': 'أخرى',
  'common.none': 'لا توجد إشارة بعد',
  'nav.menu': 'القائمة',
  'nav.language': 'اللغة',
  'nav.systemLanguage': 'لغة الجهاز',
  'footer.socials': 'SUME على شبكات التواصل الاجتماعي',
  'nav.home': 'الرئيسية',
  'nav.models': 'النماذج',
  'nav.survey': 'الاستبيان',
  'nav.contact': 'اتصل بنا',
  'nav.about': 'من نحن',
  'nav.community': 'المجتمع',
  'nav.supportAction': 'ادعمنا',
  'nav.admin': 'الإدارة',
  'footer.badge': 'SUME',
  'footer.title': 'يوم جديد للتنقل الحضري.',
  'footer.text': 'مستقبل أنظف وأهدأ وأكثر قرباً من الناس للدراجات الكهربائية في المدن الجزائرية.',
  'footer.note': 'مصمم للرحلة القادمة، وليس فقط للصفحة القادمة.',
  'footer.contactLabel': 'اتصل بنا',
  'footer.instagram': 'إنستغرام',
  'footer.tiktok': 'تيك توك',
  'footer.facebook': 'فيسبوك',
  'footer.linkedin': 'لينكدإن',
  'messages.surveySaved': 'تم استلام رد الاستبيان.',
  'messages.communitySaved': 'تمت إضافة فكرتك إلى لوحة SUME.',
  'messages.supportSaved': 'تم استلام طلب الدعم.',
  'messages.contactSaved': 'تم استلام الرسالة.',
  'messages.adminLoginSuccess': 'تم منح صلاحية الإدارة.',
  'messages.adminLoginError': 'بيانات الدخول غير صحيحة. استخدم بيانات النموذج المعروضة في الصفحة.',
  'messages.adminLogout': 'تم تسجيل الخروج من جلسة الإدارة.',
  'messages.mapPointTooClose': 'اختر نقطة خارج نطاق 0.5 كم.',
  'community.boardCountTemplate': '{count} فكرة على اللوحة',
  'admin.empty': 'لا توجد عناصر بعد.',
  'admin.insightMost': 'الأكثر طلباً',
  'admin.insightLeast': 'الأقل طلباً',
  'admin.insightPreference': 'تفضيل الدراجة',
  'admin.insightFallback': 'لا توجد بيانات كافية من الاستبيان بعد',

  'home.badge': 'التنقل الحضري',
  'models.badge': 'نماذجنا',
  'models.title': 'ثلاث طرق لعبور الجزائر العاصمة.',
  'models.text': 'كل نموذج يتبع هوية SUME البصرية: خلفية ليلية عميقة، حواف ناعمة، تفاصيل سماوية، وصور منتج في المقدمة.',
  'models.classicoSubtitle': 'الدراجة الكلاسيكية',
  'models.electroSubtitle': 'الدراجة الكهربائية',
  'models.glideSubtitle': 'السكوتر الكهربائي',
  'models.classicoText': 'تصميم خالد للرحلات اليومية داخل الجزائر العاصمة.',
  'models.electroText': 'قوة سلسة وتصميم ذكي. مصمم للمدينة ومناسب للجميع.',
  'models.glideText': 'مدمج وخفيف ومصمم لشوارع المدينة.',
  'models.maxSpeed': 'السرعة القصوى',
  'models.battery': 'البطارية',
  'models.range': 'المدى',
  'models.ideal': 'مناسب لـ',
  'models.dailyTrips': 'المشاوير اليومية',
  'models.longDistances': 'المسافات الطويلة',
  'models.shortTrips': 'المشاوير القصيرة',
  'models.frontView': 'من الأمام',
  'models.rearView': 'من الخلف',
  'models.threeQuarterView': 'من زاوية ثلاثة أرباع',
  'home.slogan': 'SUME - نصوغ مستقبل التنقل الحضري',
  'home.text': 'دراجات كهربائية مدروسة وتطبيق بسيط لتنقل أنظف وأكثر هدوءاً في المدن الجزائرية.',
  'home.cta': 'أجب عن الاستبيان',
  'home.secondary': 'عن SUME',
  'home.metric1': 'مستوى البطارية',
  'home.metric2Value': 'عدة الحمولة',
  'home.metric2': 'سلة أمامية + منصة خلفية',
  'home.metric3Label': 'المدى',
  'home.metric3Value': '72 كم',
  'home.metric4Label': 'وضعية الرحلة',
  'home.metric4': 'انسياب حضري',
  'home.conceptLabel': 'الفكرة',
  'home.conceptTitle': 'دراجة SUME واحدة، واستخدامات حضرية متعددة.',
  'home.conceptText': 'تنقل بين العمل والتسوق والمدرسة والمشاوير اليومية عبر إضافات قابلة للتخصيص وتجربة قيادة متصلة.',
  'home.conceptCard1Title': 'إضافات مرنة',
  'home.conceptCard1Text': 'سلال أمامية ومنصات خلفية وإضافات عائلية ضمن منصة واحدة.',
  'home.conceptCard2Title': 'قيادة حضرية ذكية',
  'home.conceptCard2Text': 'احجز وافتح وأدر رحلتك عبر تطبيق تنقل بسيط وواضح.',
  'home.conceptCard3Title': 'مبني على الرأي المحلي',
  'home.conceptCard3Text': 'ينمو SUME من خلال الاستبيانات والاقتراحات والملاحظات القادمة من الجزائر.',
  'home.statsLabel': 'مؤشرات مباشرة',
  'home.statsTitle': 'الاهتمام المستمر يرسم طريقة إطلاق SUME.',
  'home.stats1Label': 'دراجات مدعومة',
  'home.stats2Label': 'مشاركو الاستبيان',
  'home.stats3Label': 'الداعمون',
  'home.appLabel': 'تطبيق SUME',
  'home.appTitle': 'تحكم بسيط لكل رحلة.',
  'home.appText': 'احجز وافتح وعدّل تجهيزك من واجهة نظيفة وسريعة.',
  'home.playSmall': 'احصل عليه من',
  'home.playStore': 'Google Play',
  'home.appleSmall': 'نزّله من',
  'home.appStore': 'App Store',
  'home.appCard1Label': 'أقرب رحلة',
  'home.appCard1Text': 'البطارية 91% - وسط المدينة',
  'home.appCard2Label': 'التجهيز المختار',
  'home.appCard2Text': 'سلة + منصة حمولة',
  'home.contactLabel': 'تواصل مع SUME',
  'home.contactTitle': 'هل أنت جاهز للحديث عن تنقل حضري أنظف؟',
  'home.contactText': 'تواصل معنا بخصوص المدن التجريبية أو الجامعات أو الشراكات أو الدعم المبكر.',
  'home.social1': 'المجتمع',
  'home.social2': 'الدعم',
  'home.social3': 'إنستغرام',
  'home.heroPill1': 'سلة + مقعد طفل',
  'home.heroPill2': 'كلاسيكو أو إلكترُو',
  'home.heroPill3': 'مصمم لشوارع الجزائر',
  'home.compareLabel': 'تشكيلة الدراجات',
  'home.compareTitle': 'قارن بين تشكيلة دراجات SUME.',
  'home.compareText': 'انتقل بين ركوب يومي هادئ ومساعدة كهربائية وحمل عملي مدمج ضمن لغة تصميم واحدة.',
  'home.classicoTitle': 'Classico',
  'home.electroTitle': 'Electro',
  'home.extraBasketTitle': 'سلة أمامية',
  'home.extraBasketText': 'مساحة سريعة الوصول للحقائب والمشتريات وأغراضك اليومية.',
  'home.extraSeatTitle': 'مقعد طفل',
  'home.extraSeatText': 'مقعد خلفي ثابت للأطفال للرحلات القصيرة داخل المدينة.',
  'home.extraDeckTitle': 'منصة تخزين',
  'home.extraDeckText': 'منصة خلفية مهيأة للطرود وحقائب الظهر والحمولة اليومية.',
  'home.extraBatteryTitle': 'بطارية',
  'home.extraBatteryText': 'مساعدة كهربائية مدمجة للرحلات الحضرية الأطول بجهد أقل.',

  'survey.badge': 'استبيان المستخدمين',
  'survey.title': 'ساعدنا في تشكيل SUME للسوق الجزائري.',
  'survey.text': 'نجمع احتياجات المستخدمين الحقيقية حول السعر والإضافات والعادات وكيف يمكن أن يدخل SUME في الحياة اليومية.',
  'survey.savedLabel': 'الردود المحفوظة',
  'survey.storageLabel': 'وضع التخزين',
  'survey.storageValue': 'نموذج محلي',
  'survey.formLabel': 'ملف المستخدم',
  'survey.formTitle': 'أكمل استبيان SUME',
  'survey.section1': 'المعلومات الشخصية',
  'survey.section2': 'أسئلة المشروع',
  'survey.section3': 'ابقَ على تواصل',
  'survey.nameLabel': 'الاسم الكامل',
  'survey.namePlaceholder': 'اسمك',
  'survey.emailLabel': 'البريد الإلكتروني',
  'survey.emailPlaceholder': 'name@email.com',
  'survey.categoryLabel': 'الفئة',
  'survey.categoryDefault': 'اختر فئة',
  'survey.category.student': 'طالب',
  'survey.category.worker': 'عامل',
  'survey.category.retired': 'متقاعد',
  'survey.category.freelancer': 'مستقل',
  'survey.category.other': 'أخرى',
  'survey.ageLabel': 'العمر',
  'survey.ageDefault': 'اختر الفئة العمرية',
  'survey.age.under18': 'أقل من 18',
  'survey.age.18to24': 'من 18 إلى 24',
  'survey.age.25to34': 'من 25 إلى 34',
  'survey.age.35to49': 'من 35 إلى 49',
  'survey.age.50plus': '50 فما فوق',
  'survey.frequencyLabel': 'كم مرة تستخدم الدراجة؟',
  'survey.frequencyDefault': 'اختر التكرار',
  'survey.frequency.daily': 'يومياً',
  'survey.frequency.weekly': 'أسبوعياً',
  'survey.frequency.monthly': 'شهرياً',
  'survey.frequency.never': 'أبداً',
  'survey.priceLabel': 'كم ستدفع مقابل الرحلة؟',
  'survey.priceDefault': 'اختر نطاق السعر',
  'survey.price.100to200': 'من 100 إلى 200 دج',
  'survey.price.200to400': 'من 200 إلى 400 دج',
  'survey.price.400to700': 'من 400 إلى 700 دج',
  'survey.price.700plus': '700 دج وأكثر',
  'survey.preferenceLabel': 'أي نوع من الدراجات تفضّل؟',
  'survey.pref.electric': 'كهربائية',
  'survey.pref.classic': 'عادية',
  'survey.pref.both': 'كلاهما',
  'survey.equipmentLabel': 'ما الإضافات التي تحتاجها؟',
  'survey.equipment.baby': 'مقعد طفل',
  'survey.equipment.storage': 'منصة تخزين',
  'survey.equipment.basket': 'سلة أمامية',
  'survey.otherLabel': 'معدات أخرى',
  'survey.otherPlaceholder': 'أخبرنا بما تحتاجه',
  'survey.useLabel': 'في ماذا ستستخدمها غالباً؟',
  'survey.useDefault': 'اختر استخداماً رئيسياً',
  'survey.use.work': 'العمل',
  'survey.use.school': 'المدرسة',
  'survey.use.fitness': 'الرياضة',
  'survey.use.other': 'أخرى',
  'survey.replaceLabel': 'هل يمكن أن يستبدل SUME النقل العمومي بالنسبة لك؟',
  'survey.replaceDefault': 'اختر إجابة',
  'survey.replace.full': 'نعم، بالكامل',
  'survey.replace.partial': 'نعم، جزئياً',
  'survey.replace.depends': 'ربما، حسب الظروف',
  'survey.replace.no': 'لا',
  'survey.suggestionLabel': 'ماذا يجب أن يضيف SUME أيضاً؟',
  'survey.suggestionPlaceholder': 'شارك اقتراحاً أو ملاحظة',
  'survey.mapTitle': 'حدد نقاط SUME التي تناسبك',
  'survey.mapText': 'اضغط على الخريطة لتحديد نقاط مفيدة أو مسارات أو وجهات داخل الجزائر العاصمة.',
  'survey.mapHint': 'ابقها بسيطة: أضف فقط النقاط الأهم في تنقلك اليومي.',
  'survey.mapCountLabel': 'النقاط المحددة',
  'survey.mapClear': 'مسح العلامات',
  'survey.mapEmpty': 'لا توجد نقاط محددة على الخريطة بعد.',
  'survey.mapPointTemplate': 'النقطة {index}',
  'survey.mapUnavailable': 'تعذر تحميل الخريطة حالياً.',
  'survey.mapLocating': 'جارٍ تحديد المنطقة...',
  'survey.unknownPlace': 'غير معروف',
  'survey.geocodingStatus': 'يجري إنهاء تحديد أسماء الأماكن للنقاط المختارة...',
  'survey.submittedLabel': 'آخر إرسال',
  'survey.submittedTitle': 'النقاط المحفوظة على الخريطة',
  'survey.submittedText': 'تم حفظ هذه النقاط مع أحدث رد على الاستبيان.',
  'survey.submittedEmpty': 'لم يتم حفظ أي نقاط خريطة مع أحدث رد.',
  'survey.topAreasLabel': 'أكثر المناطق اختياراً',
  'survey.topAreasText': 'الأماكن الأكثر اختياراً عبر الردود المحفوظة.',
  'survey.topAreasEmpty': 'ستظهر المناطق الأعلى بعد حفظ أول اختيارات مسماة على الخريطة.',
  'survey.topAreaTemplate': '{place}: {count}',
  'survey.landmark.metro': 'محطة مترو',
  'survey.landmark.bus': 'موقف حافلات',
  'survey.landmark.tram': 'محطة ترامواي',
  'survey.landmark.train': 'محطة قطار',
  'survey.landmark.university': 'جامعة',
  'survey.landmark.important': 'موقع مهم',
  'survey.beta': 'أريد أن أكون مختبِراً تجريبياً',
  'survey.updates': 'أريد تلقي التحديثات عبر البريد',
  'survey.betaHint': 'احصل على وصول مبكر إلى أول تجربة SUME للمستخدمين وشارك رأيك قبل الإطلاق.',
  'survey.updatesHint': 'تلقَّ أخبار الإطلاق وتحديثات المدن التجريبية ومراحل التقدم عبر البريد.',
  'survey.submit': 'إرسال الرد',
  'survey.reset': 'إعادة تعيين',
  'survey.sideLabel': 'كيف يستخدم SUME هذه البيانات',
  'survey.sideTitle': 'لماذا هذه الإجابات مهمة',
  'survey.sideItem1': 'آراء الأسعار تساعدنا على تشكيل عرض مناسب للسوق الجزائري.',
  'survey.sideItem2': 'نوع الدراجة والإضافات يوضحان أي تجهيزات مطلوبة أكثر.',
  'survey.sideItem3': 'عادات الاستخدام تساعدنا على تحديد أماكن الانطلاق الأولى.',
  'survey.idleStatus': 'جاهز لالتقاط الرأي التالي.',
});

Object.assign(TRANSLATIONS.ar, {
  'about.badge': 'عن SUME',
  'about.title': 'يبني SUME brand new day للتنقل الحضري.',
  'about.text': 'SUME شركة للتنقل الخفيف تؤجّر مجموعة من النماذج لفترات قصيرة وبأسعار معقولة في أنحاء الجزائر العاصمة، وعلى مستوى البلاد مستقبلاً.',
  'about.originLabel': 'الاسم والمعنى',
  'about.originTitle': 'اسم SUME مستوحى من الكلمة اليابانية "yume".',
  'about.originText': 'تعني yume الحلم. ويحوّل SUME هذا الإلهام إلى علامة تنقل عملية وعصرية وأكثر راحة في الحياة اليومية.',
  'about.systemLabel': 'النظام',
  'about.systemTitle': 'منصة كهربائية واحدة، واستخدامات حضرية متعددة.',
  'about.systemText': 'يجمع SUME بين دراجات ذكية وإضافات مرنة وتطبيق بسيط ليتأقلم مع العمل والمدرسة والتسوق والتنقل داخل المدينة.',
  'about.card1Title': 'تصميم هادئ',
  'about.card1Text': 'هوية واضحة ومطمئنة مستوحاة من الحركة السلسة والاستخدام اليومي.',
  'about.card2Title': 'نمو يقوده المجتمع',
  'about.card2Text': 'الاستبيانات والاقتراحات والملاحظات المحلية توجه الأسعار والمحطات والخيارات.',
  'about.card3Title': 'مصمم للجزائر',
  'about.card3Text': 'يُبنى SUME حول العادات المحلية وظروف المدن واحتياجات النقل اليومية.',
  'about.ctaLabel': 'انضم إلى brand new day',
  'about.ctaTitle': 'ساعدنا في رسم إطلاق SUME.',
  'about.ctaPrimary': 'شارك رأيك',
  'about.ctaSecondary': 'اسأل أو اقترح',

  'community.badge': 'المجتمع',
  'community.title': 'الأفكار والأسئلة تجعل SUME أوضح وأقوى.',
  'community.text': 'شارك ما الذي يجب أن يوجد، وما الذي يجب أن يتحسن، وما الذي يحتاجه المستخدمون في الجزائر فعلاً.',
  'community.formLabel': 'أرسل فكرة',
  'community.formTitle': 'أخبرنا بما الذي سيجعل SUME أفضل.',
  'community.nameLabel': 'اسمك',
  'community.namePlaceholder': 'الاسم',
  'community.topicLabel': 'الموضوع',
  'community.topicPlaceholder': 'مثال: أماكن المحطات',
  'community.messageLabel': 'الاقتراح',
  'community.messagePlaceholder': 'شارك فكرتك',
  'community.submit': 'أضف إلى اللوحة',
  'community.guideLabel': 'ما الذي يفيد أكثر',
  'community.guideTitle': 'ملاحظات مفيدة لـ SUME.',
  'community.guide1': 'أين يجب أن تبدأ الدراجات والمحطات أولاً',
  'community.guide2': 'ما الإضافات المهمة للعائلة والمدرسة والمشاوير',
  'community.guide3': 'ما الذي يجب أن يسهله التطبيق للمستخدمين',
  'community.idleStatus': 'لوحة الأفكار جاهزة لاقتراحك التالي.',
  'community.boardLabel': 'لوحة المجتمع',
  'community.boardTitle': 'أحدث الاقتراحات',
  'community.boardText': 'تظهر أفكار المجتمع هنا بشكل مباشر.',
  'community.qaLabel': 'الأسئلة والأجوبة',
  'community.qaTitle': 'إجابات سريعة عن SUME.',
  'community.qa1Q': 'هل سيقدم SUME دراجات كهربائية فقط؟',
  'community.qa1A': 'التركيز الحالي على الدراجات الكهربائية، لكن آراء المستخدمين ستساعدنا على تحديد مدى توسع العرض.',
  'community.qa2Q': 'هل سيكون SUME مناسباً للمدن الجزائرية؟',
  'community.qa2A': 'نعم. الأسعار ومناطق الانطلاق والخصائص تُبنى خصيصاً وفق عادات المستخدمين وظروف المدن الجزائرية.',
  'community.qa3Q': 'هل يمكنني المساعدة قبل الإطلاق؟',
  'community.qa3A': 'نعم. يمكنك الإجابة على الاستبيان أو إرسال الأفكار هنا أو تسجيل اهتمامك بالدعم والنسخة التجريبية عبر الموقع.',

  'support.badge': 'ادعم SUME',
  'support.title': 'ساعد في تمويل طريقة أنظف وأكثر قرباً من الناس للتنقل داخل المدينة.',
  'support.text': 'نبحث عن مؤمنين مبكرين وشركاء تجريبيين ودعم استراتيجي لنقل SUME من الفكرة إلى الواقع.',
  'support.tier1Title': 'داعم مبكر',
  'support.tier1Text': 'للأشخاص الذين يريدون دعم الفكرة ومتابعة التقدم والمساعدة في تأكيد الطلب.',
  'support.tier2Title': 'شريك تجريبي',
  'support.tier2Text': 'للجامعات وأصحاب العمل والجهات المحلية الراغبة في اختبار SUME في ظروف حقيقية.',
  'support.tier3Title': 'حليف استراتيجي',
  'support.tier3Text': 'للمستثمرين والرعاة والمؤسسات التي تريد دعم مستقبل التنقل الحضري.',
  'support.formLabel': 'تواصل التمويل',
  'support.formTitle': 'أخبرنا كيف ترغب في دعم المشروع.',
  'support.nameLabel': 'الاسم الكامل',
  'support.namePlaceholder': 'اسمك',
  'support.emailLabel': 'البريد الإلكتروني',
  'support.emailPlaceholder': 'name@email.com',
  'support.typeLabel': 'نوع الدعم',
  'support.typeDefault': 'اختر نوع الدعم',
  'support.type.angel': 'داعم مبكر',
  'support.type.partner': 'شريك تجريبي',
  'support.type.pilot': 'حليف استراتيجي',
  'support.messageLabel': 'كيف يمكنك المساعدة؟',
  'support.messagePlaceholder': 'شارك فكرة دعمك',
  'support.submit': 'إرسال الطلب',
  'support.directLabel': 'تواصل مباشر',
  'support.directTitle': 'هل تريد الوصول إلى الفريق مباشرة؟',
  'support.idleStatus': 'طلبات الدعم جاهزة ليقوم فريق SUME بمتابعتها.',

  'contact.badge': 'اتصل بنا',
  'contact.title': 'تواصل مع فريق SUME بخصوص البرامج التجريبية أو الإعلام أو الشراكات أو الأسئلة حول المنتج.',
  'contact.text': 'سواء كنت تمثل مدينة أو شركة أو جامعة أو مجتمع مستخدمين، يسعدنا معرفة كيف يمكن لـ SUME تحسين التنقل الحضري.',
  'contact.card1Title': 'البريد',
  'contact.card2Title': 'الهاتف',
  'contact.card3Title': 'مركز التجربة',
  'contact.card3Text': 'حي الابتكار في الجزائر العاصمة، بموعد مسبق',
  'contact.formLabel': 'أرسل رسالة',
  'contact.formTitle': 'سنوجه طلبك إلى الجهة المناسبة داخل الفريق.',
  'contact.nameLabel': 'الاسم',
  'contact.namePlaceholder': 'اسمك',
  'contact.emailLabel': 'البريد الإلكتروني',
  'contact.emailPlaceholder': 'name@email.com',
  'contact.companyLabel': 'الشركة أو المؤسسة',
  'contact.companyPlaceholder': 'اختياري',
  'contact.messageLabel': 'الرسالة',
  'contact.messagePlaceholder': 'أخبرنا كيف يمكننا المساعدة',
  'contact.submit': 'إرسال الرسالة',
  'contact.quickLabel': 'روابط سريعة',
  'contact.quickTitle': 'مسارات مفيدة داخل النموذج.',
  'contact.quick1': 'شارك رأيك عبر الاستبيان',
  'contact.quick2': 'أرسل اقتراحات للمنتج',
  'contact.quick3': 'ناقش الدعم أو التجربة',
  'contact.idleStatus': 'الرسائل جاهزة ليتم توجيهها إلى فريق SUME المناسب.',

  'admin.badge': 'الإدارة',
  'admin.title': 'نظرة الإدارة في SUME ولقطة سريعة عن طلب المستخدمين.',
  'admin.text': 'سجّل الدخول لمراجعة الردود وطلبات الدعم واقتراحات المجتمع وأكثر ما يريده الناس.',
  'admin.loginLabel': 'دخول تجريبي',
  'admin.loginTitle': 'الوصول إلى لوحة تحكم SUME',
  'admin.emailLabel': 'البريد الإلكتروني',
  'admin.passwordLabel': 'كلمة المرور',
  'admin.note': 'لا تتوفر بيانات دخول افتراضية للإدارة.',
  'admin.submit': 'تسجيل الدخول',
  'admin.dashboardLabel': 'لوحة التحكم',
  'admin.dashboardTitle': 'نشاط SUME المسجل',
  'admin.logout': 'تسجيل الخروج',
  'admin.metric1': 'ردود الاستبيان',
  'admin.metric2': 'جهات الدعم',
  'admin.metric3': 'أفكار المجتمع',
  'admin.insightLabel': 'طلب المستخدمين',
  'admin.insightTitle': 'ما الذي يريده المستخدمون أكثر وما الذي يطلبونه أقل.',
  'admin.mapLabel': 'خريطة الطلب',
  'admin.mapTitle': 'الأماكن الأكثر اختياراً ضمن نصف كيلومتر.',
  'admin.mapText': 'تجمع هذه الخريطة النقاط التي اختارها المستخدمون في مناطق ساخنة عندما تقع ضمن 500 متر من بعضها.',
  'admin.mapZones': 'مناطق التجمع',
  'admin.mapVotes': 'النقاط المختارة',
  'admin.mapPeak': 'أقوى منطقة',
  'admin.mapPeakNone': 'لا توجد منطقة قوية بعد',
  'admin.mapEmpty': 'لا توجد نقاط خريطة محفوظة في الاستبيانات بعد.',
  'admin.mapUnavailable': 'تعذر تحميل خريطة الإدارة حالياً.',
  'admin.hotspotName': 'منطقة {index}',
  'admin.hotspotCount': '{count} اختيار',
  'admin.hotspotRadius': 'نطاق 0.5 كم',
  'admin.placesLabel': 'الأماكن',
  'admin.hotspotPlacesNone': 'لا يوجد اسم مكان بعد',
  'admin.responsesLabel': 'الردود',
  'admin.responsesTitle': 'إرسالات الاستبيان',
  'admin.supportersLabel': 'الداعمون',
  'admin.supportersTitle': 'جهات التمويل والشراكات',
  'admin.ideasLabel': 'الأفكار',
  'admin.ideasTitle': 'تدفق اقتراحات المجتمع',
});

Object.assign(TRANSLATIONS.en, {
  'messages.ownerLoginSuccess': 'Owner access granted.',
  'messages.ownerLoginError': 'Incorrect owner credentials.',
  'messages.ownerLogout': 'Owner session closed.',
  'messages.adminCredentialSaved': 'Admin credentials saved.',
  'messages.adminCredentialExists': 'This admin email already exists.',
  'messages.adminCredentialReserved': 'The owner email stays reserved for the owner console.',
  'messages.adminCredentialInvalid': 'Enter both an email and a password for the new admin account.',
  'owner.badge': 'Owner console',
  'owner.title': 'Private SUME control for admin access and demand review.',
  'owner.text': 'Sign in with the owner credentials to manage admin accounts and review the same data visible in the standard admin dashboard.',
  'owner.loginLabel': 'Owner login',
  'owner.loginTitle': 'Access the private SUME console',
  'owner.submit': 'Log in',
  'owner.dashboardLabel': 'Owner dashboard',
  'owner.dashboardTitle': 'Private SUME activity overview',
  'owner.accessLabel': 'Admin access',
  'owner.accessTitle': 'Add email and password combinations for the admin page.',
  'owner.passwordLabel': 'Password',
  'owner.addAdmin': 'Add admin access',
  'owner.idleStatus': 'Owner access is ready.',
  'owner.empty': 'No admin credentials saved yet.',
  'survey.validationMap': 'Select at least one map location before submitting.',
  'survey.flow.question': 'Question',
  'survey.flow.optional': 'Optional',
  'survey.flow.progress': 'Survey progress',
  'survey.flow.next': 'Continue',
  'survey.flow.back': 'Back',
  'survey.submit': 'Submit response',
  'survey.flow.markCenter': 'Mark map center',
  'survey.flow.saving': 'Saving your response…',
  'survey.flow.saveError': 'Your response could not be saved. Your answers are still here. Please try again.',
  'survey.flow.closed': 'The survey is not accepting responses right now.',
  'survey.flow.thanks': 'Thanks for shaping SUME.',
  'survey.validationRequired': 'Complete the required survey fields before submitting.',
  'home.compareTitle': 'Compare the SUME bike lineup.',
  'home.compareText': 'Move between calm everyday riding, electric support, and compact utility carry using one shared design language.',
  'home.scooterTitle': 'Glide',
  'home.extraGpsTitle': 'GPS',
  'home.extraGpsText': 'Compact front navigation support for safer routing and easier pickup guidance.',
  'home.extraPhoneTitle': 'Phone holder',
  'home.extraPhoneText': 'A secure mount that keeps navigation visible on every model.',
  'home.rearSetupLabel': 'Rear setup',
  'home.rearSetupText': 'Choose between child seating and extra cargo space for the bike models.',
});

Object.assign(TRANSLATIONS.fr, {
  'messages.ownerLoginSuccess': 'Acces proprietaire autorise.',
  'messages.ownerLoginError': 'Identifiants proprietaire incorrects.',
  'messages.ownerLogout': 'Session proprietaire fermee.',
  'messages.adminCredentialSaved': 'Les identifiants admin ont ete enregistres.',
  'messages.adminCredentialExists': 'Cet email admin existe deja.',
  'messages.adminCredentialReserved': 'L email proprietaire reste reserve a la console proprietaire.',
  'messages.adminCredentialInvalid': 'Entrez un email et un mot de passe pour le nouvel admin.',
  'owner.badge': 'Console proprietaire',
  'owner.title': 'Controle prive SUME pour les acces admin et la lecture de la demande.',
  'owner.text': 'Connectez-vous avec les identifiants proprietaire pour gerer les comptes admin et consulter les memes donnees que sur le tableau de bord admin.',
  'owner.loginLabel': 'Connexion proprietaire',
  'owner.loginTitle': 'Acceder a la console privee SUME',
  'owner.submit': 'Se connecter',
  'owner.dashboardLabel': 'Tableau proprietaire',
  'owner.dashboardTitle': 'Vue privee de l activite SUME',
  'owner.accessLabel': 'Acces admin',
  'owner.accessTitle': 'Ajoutez des combinaisons email et mot de passe pour la page admin.',
  'owner.passwordLabel': 'Mot de passe',
  'owner.addAdmin': 'Ajouter un acces admin',
  'owner.idleStatus': 'L acces proprietaire est pret.',
  'owner.empty': 'Aucun identifiant admin enregistre pour le moment.',
  'survey.validationMap': 'Selectionnez au moins un lieu sur la carte avant l envoi.',
  'survey.flow.question': 'Question',
  'survey.flow.optional': 'Facultatif',
  'survey.flow.progress': 'Progression du sondage',
  'survey.flow.next': 'Continuer',
  'survey.flow.back': 'Retour',
  'survey.flow.markCenter': 'Marquer le centre de la carte',
  'survey.flow.saving': 'Enregistrement de votre réponse…',
  'survey.flow.saveError': 'Votre réponse n’a pas pu être enregistrée. Vos réponses sont toujours là. Réessayez.',
  'survey.flow.closed': 'Le questionnaire n’accepte pas de réponses pour le moment.',
  'survey.flow.thanks': 'Merci d’aider à façonner SUME.',
  'survey.validationRequired': 'Completez les champs obligatoires du sondage avant l envoi.',
  'home.compareTitle': 'Comparez la gamme velo SUME.',
  'home.compareText': 'Passez d un ride quotidien calme a une assistance electrique ou a une version utilitaire compacte avec un langage produit commun.',
  'home.scooterTitle': 'Glide',
  'home.extraGpsTitle': 'GPS',
  'home.extraGpsText': 'Une aide de navigation frontale compacte pour des trajets plus clairs et des points de rendez-vous plus simples.',
  'home.extraPhoneTitle': 'Support telephone',
  'home.extraPhoneText': 'Un support stable pour garder la navigation visible sur chaque modele.',
  'home.rearSetupLabel': 'Configuration arriere',
  'home.rearSetupText': 'Choisissez entre un siege enfant et plus d espace cargo pour les modeles velo.',
});

Object.assign(TRANSLATIONS.ar, {
  'messages.ownerLoginSuccess': 'تم منح صلاحية المالك.',
  'messages.ownerLoginError': 'بيانات دخول المالك غير صحيحة.',
  'messages.ownerLogout': 'تم إغلاق جلسة المالك.',
  'messages.adminCredentialSaved': 'تم حفظ بيانات دخول الإدارة.',
  'messages.adminCredentialExists': 'هذا البريد الإداري موجود بالفعل.',
  'messages.adminCredentialReserved': 'بريد المالك مخصص للوحة المالك فقط.',
  'messages.adminCredentialInvalid': 'أدخل بريداً إلكترونياً وكلمة مرور لحساب الإدارة الجديد.',
  'owner.badge': 'لوحة المالك',
  'owner.title': 'تحكم SUME الخاص لإدارة الوصول ومراجعة الطلب.',
  'owner.text': 'سجّل الدخول ببيانات المالك لإدارة حسابات الإدارة ومراجعة نفس البيانات الظاهرة في صفحة الإدارة العادية.',
  'owner.loginLabel': 'دخول المالك',
  'owner.loginTitle': 'الوصول إلى لوحة SUME الخاصة',
  'owner.submit': 'تسجيل الدخول',
  'owner.dashboardLabel': 'لوحة المالك',
  'owner.dashboardTitle': 'نظرة خاصة على نشاط SUME',
  'owner.accessLabel': 'وصول الإدارة',
  'owner.accessTitle': 'أضف مجموعات البريد الإلكتروني وكلمات المرور لصفحة الإدارة.',
  'owner.passwordLabel': 'كلمة المرور',
  'owner.addAdmin': 'إضافة وصول إداري',
  'owner.idleStatus': 'وصول المالك جاهز.',
  'owner.empty': 'لا توجد بيانات دخول إدارية محفوظة بعد.',
  'survey.validationMap': 'حدّد موقعاً واحداً على الأقل على الخريطة قبل الإرسال.',
  'survey.flow.question': 'السؤال',
  'survey.flow.optional': 'اختياري',
  'survey.flow.progress': 'تقدّم الاستبيان',
  'survey.flow.next': 'متابعة',
  'survey.flow.back': 'رجوع',
  'survey.flow.markCenter': 'حدّد مركز الخريطة',
  'survey.flow.saving': 'جارٍ حفظ إجابتك…',
  'survey.flow.saveError': 'تعذّر حفظ إجابتك. إجاباتك ما زالت هنا. حاول مرة أخرى.',
  'survey.flow.closed': 'الاستبيان لا يستقبل إجابات في الوقت الحالي.',
  'survey.flow.thanks': 'شكرًا لمساهمتك في بناء SUME.',
  'survey.validationRequired': 'أكمل الحقول المطلوبة في الاستبيان قبل الإرسال.',
  'home.compareTitle': 'قارن بين تشكيلة دراجات SUME.',
  'home.compareText': 'انتقل بين ركوب يومي هادئ ومساعدة كهربائية وحمل عملي مدمج ضمن لغة تصميم واحدة.',
  'home.scooterTitle': 'Glide',
  'home.extraGpsTitle': 'GPS',
  'home.extraGpsText': 'مساعدة ملاحة أمامية مدمجة لمسارات أوضح ونقاط لقاء أسهل.',
  'home.extraPhoneTitle': 'حامل هاتف',
  'home.extraPhoneText': 'حامل ثابت يُبقي الملاحة مرئية على كل نموذج.',
  'home.rearSetupLabel': 'التجهيز الخلفي',
  'home.rearSetupText': 'اختر بين مقعد الطفل ومساحة حمولة أكبر في نماذج الدراجات.',
});

Object.assign(TRANSLATIONS.en, {
  'nav.stations': 'Stations',
  'landing.homeTitlePrefix': 'Ride with',
  'landing.fleetTitle': 'Meet the SUME fleet.',
  'landing.fleetClassico': 'City bike',
  'landing.fleetElectro': 'E-bike',
  'landing.fleetGlide': 'E-scooter',
  'landing.homeAbout': 'About Us',
  'nav.downloadApp': 'Download App',
  'nav.riderAccount': 'Sign Up',
  'account.title': 'SUME account',
  'account.text': 'This is a prototype. Rider accounts are stored in this browser. Use a test password.',
  'account.appLink': 'Explore the SUME app',
  'account.login': 'Log In',
  'account.email': 'Email',
  'account.password': 'Password',
  'account.create': 'Create rider account',
  'account.signedIn': 'Signed in',
  'account.logout': 'Log Out',
  'account.invalid': 'Incorrect email or password.',
  'account.unavailable': 'This email cannot be registered. Try logging in.',
  'account.storageError': 'Account access is unavailable in this browser.',
  'landing.heroPhoto': 'SUME bikes and scooter on the Algiers waterfront',
  'landing.appLabel': 'App preview',
  'landing.appTitle': 'All of SUME, in your pocket.',
  'landing.appPoint1': 'Find the nearest station',
  'landing.appPoint2': 'Choose your model',
  'landing.appPoint3': 'Add extras for your ride',
  'landing.appPoint4': 'Reserve in seconds',
  'landing.appSlogan': 'for a brand new life',
  'landing.stationPhotos': 'Station photos',
  'landing.stationPrevious': 'Previous station photo',
  'landing.stationNext': 'Next station photo',
  'landing.stationPause': 'Pause station photos',
  'landing.stationPlay': 'Play station photos',
  'landing.storeNote': 'Direct download links are pending.',
  'landing.launchLabel': 'First launch',
  'landing.launchTitle': 'Algiers is our starting ground.',
  'landing.launchText': 'Explore the first stations planned for launch.',
  'landing.footerText': "SUME, Algiers' soft-mobility network. Moving together toward a greener, more connected city.",
  'landing.footerNavigation': 'Navigation',
  'landing.footerResources': 'Resources',
  'landing.footerFaq': 'FAQ',
  'landing.footerSafety': 'Safety',
  'landing.footerPrivacy': 'Privacy',
  'landing.footerTerms': 'Terms of use',
  'landing.footerTeamAccess': 'Team access',
  'landing.footerTeamText': 'Admin and owner dashboards for station data, survey signals, and partner leads.',
  'landing.footerAdminLogin': 'Admin login',
  'landing.footerOwnerSpace': 'Owner space',
  'landing.footerRights': 'SUME. All rights reserved.',
  'landing.footerMade': 'Made in Algiers',
  'app.ready': 'SUME Ready',
  'app.swipe': 'Swipe into your next ride',
  'app.nearestStation': 'Nearest station',
  'app.open': 'Open SUME',
});

Object.assign(TRANSLATIONS.fr, {
  'common.brandCaption': 'Un nouveau jour',
  'nav.models': 'Modèles',
  'nav.about': 'À propos',
  'nav.community': 'Communauté',
  'nav.stations': 'Stations',
  'landing.homeTitlePrefix': 'Roulez avec',
  'landing.fleetTitle': 'Découvrez la flotte SUME.',
  'landing.fleetClassico': 'Vélo de ville',
  'landing.fleetElectro': 'Vélo électrique',
  'landing.fleetGlide': 'Trottinette électrique',
  'landing.homeAbout': 'À propos de nous',
  'nav.downloadApp': 'Télécharger l’application',
  'nav.riderAccount': 'Inscription',
  'account.title': 'Compte SUME',
  'account.text': 'Ce prototype conserve les comptes dans ce navigateur. Utilisez un mot de passe de test.',
  'account.appLink': 'Découvrir l’application SUME',
  'account.login': 'Connexion',
  'account.email': 'Adresse e-mail',
  'account.password': 'Mot de passe',
  'account.create': 'Créer un compte',
  'account.signedIn': 'Connecté',
  'account.logout': 'Déconnexion',
  'account.invalid': 'Adresse e-mail ou mot de passe incorrect.',
  'account.unavailable': 'Cette adresse ne peut pas être inscrite. Essayez de vous connecter.',
  'account.storageError': 'L’accès au compte est indisponible dans ce navigateur.',
  'landing.heroPhoto': 'Vélos et trottinette SUME sur le front de mer d’Alger',
  'footer.title': 'Un nouveau jour pour la mobilité urbaine.',
  'footer.text': 'Un avenir plus propre, plus calme et plus accessible pour les vélos électriques dans les villes algériennes.',
  'footer.note': 'Conçu pour le prochain trajet, pas seulement pour la prochaine page.',
  'messages.surveySaved': 'La réponse au sondage a été enregistrée.',
  'messages.communitySaved': 'Votre idée a été ajoutée au tableau SUME.',
  'messages.supportSaved': 'La demande de soutien a été reçue.',
  'messages.contactSaved': 'Le message a été reçu.',
  'messages.adminLoginSuccess': 'Accès administrateur autorisé.',
  'messages.adminLoginError': 'Identifiants incorrects. Utilisez les informations du prototype affichées sur la page.',
  'messages.adminLogout': 'Session administrateur fermée.',
  'community.boardCountTemplate': '{count} idées sur le tableau',
  'admin.empty': 'Aucune entrée pour le moment.',
  'admin.insightPreference': 'Préférence de vélo',
  'admin.insightFallback': "Pas encore assez de données d'enquête.",
  'landing.appLabel': "Aperçu de l'application",
  'landing.appTitle': 'Tout SUME dans votre poche.',
  'landing.appPoint1': 'Trouver la station la plus proche',
  'landing.appPoint2': 'Choisir votre modèle',
  'landing.appPoint3': 'Ajouter des extras à votre trajet',
  'landing.appPoint4': 'Réserver en quelques secondes',
  'landing.appSlogan': 'pour une toute nouvelle vie',
  'landing.stationPhotos': 'Photos des stations',
  'landing.stationPrevious': 'Photo précédente',
  'landing.stationNext': 'Photo suivante',
  'landing.stationPause': 'Mettre le diaporama en pause',
  'landing.stationPlay': 'Lancer le diaporama',
  'landing.storeNote': 'Les liens de téléchargement directs sont à venir.',
  'landing.launchLabel': 'Premier lancement',
  'landing.launchTitle': 'Alger est notre point de départ.',
  'landing.launchText': 'Explorez les premières stations prévues pour le lancement.',
  'landing.footerText': 'SUME, le réseau de mobilité douce d’Alger. Avançons ensemble vers une ville plus verte et plus connectée.',
  'landing.footerNavigation': 'Navigation',
  'landing.footerResources': 'Ressources',
  'landing.footerFaq': 'FAQ',
  'landing.footerSafety': 'Sécurité',
  'landing.footerPrivacy': 'Confidentialité',
  'landing.footerTerms': "Conditions d'utilisation",
  'landing.footerTeamAccess': "Accès équipe",
  'landing.footerTeamText': 'Tableaux de bord admin et propriétaire pour les stations, les signaux du sondage et les contacts partenaires.',
  'landing.footerAdminLogin': 'Connexion admin',
  'landing.footerOwnerSpace': 'Espace propriétaire',
  'landing.footerRights': 'SUME. Tous droits réservés.',
  'landing.footerMade': 'Créé à Alger',
  'app.ready': 'SUME prêt',
  'app.swipe': 'Glissez vers votre prochain trajet',
  'app.nearestStation': 'Station la plus proche',
  'app.open': 'Ouvrir SUME',
  'models.badge': 'Nos modèles',
  'models.title': 'Trois façons de traverser Alger.',
  'models.text': 'Chaque modèle reprend la direction visuelle de SUME : fond nocturne profond, contours doux, détails cyan et visuels produit au premier plan.',
  'models.classicoSubtitle': 'Le vélo classique',
  'models.electroSubtitle': 'Le vélo électrique',
  'models.glideSubtitle': 'La trottinette électrique',
  'models.classicoText': 'Un design intemporel, pensé pour les trajets quotidiens à Alger.',
  'models.electroText': 'Une assistance fluide et un design intelligent. Pensé pour la ville, fait pour tous.',
  'models.glideText': 'Compacte, agile et conçue pour les rues de la ville.',
  'models.battery': 'Batterie',
  'models.ideal': 'Idéal pour',
  'models.dailyTrips': 'les trajets quotidiens',
  'models.longDistances': 'les longues distances',
  'models.shortTrips': 'les courts trajets',
  'models.frontView': 'Vue avant',
  'models.rearView': 'Vue arrière',
  'models.threeQuarterView': 'Vue de trois quarts',
  'survey.badge': 'Sondage utilisateurs',
  'survey.title': 'Aidez-nous à adapter SUME au marché algérien.',
  'survey.text': 'Nous recueillons les besoins réels des utilisateurs : prix, extras, habitudes et place possible de SUME dans le quotidien.',
  'survey.formTitle': 'Compléter le sondage SUME',
  'survey.category.student': 'Étudiant',
  'survey.category.retired': 'Retraité',
  'survey.ageLabel': 'Âge',
  'survey.frequencyLabel': 'À quelle fréquence utilisez-vous un vélo ?',
  'survey.priceLabel': 'Combien paieriez-vous pour un trajet ?',
  'survey.preferenceLabel': 'Quel type de vélo préféreriez-vous ?',
  'survey.pref.electric': 'Électrique',
  'survey.equipment.baby': 'Siège enfant',
  'survey.use.school': 'École',
  'survey.replaceLabel': 'SUME pourrait-il remplacer les transports publics pour vous ?',
  'survey.suggestionPlaceholder': 'Partagez une suggestion ou une préoccupation',
  'survey.mapTitle': 'Placez vos points SUME idéaux',
  'survey.mapText': 'Touchez la carte pour marquer des points de prise en charge, des trajets ou des destinations utiles dans Alger.',
  'survey.mapCountLabel': 'Points sélectionnés',
  'survey.mapEmpty': 'Aucun point sélectionné sur la carte pour le moment.',
  'survey.geocodingStatus': 'Identification des lieux sélectionnés en cours...',
  'survey.submittedLabel': 'Dernière réponse',
  'survey.submittedText': 'Ces points ont été enregistrés avec la réponse la plus récente.',
  'survey.topAreasText': 'Les lieux les plus sélectionnés dans les réponses enregistrées.',
  'survey.landmark.metro': 'Station de métro',
  'survey.landmark.bus': 'Arrêt de bus',
  'survey.landmark.tram': 'Arrêt de tramway',
  'survey.landmark.university': 'Université',
  'survey.beta': 'Devenir bêta-testeur',
  'survey.betaHint': 'Accédez en avant-première à la première expérience SUME et partagez votre avis avant le lancement.',
  'survey.submit': 'Envoyer la réponse',
  'survey.sideItem1': 'Les retours sur les prix nous aident à construire une offre adaptée au marché algérien.',
  'about.badge': 'À propos de SUME',
  'about.title': 'SUME construit un nouveau jour pour la mobilité urbaine.',
  'about.text': 'SUME est une entreprise de micromobilité qui propose différents modèles à la location de courte durée, à prix abordable, dans tout Alger puis, à terme, dans toute l’Algérie.',
  'about.originTitle': 'SUME est inspiré du mot japonais « yume ».',
  'about.originText': 'Yume signifie rêve. SUME transforme cette inspiration en une marque de mobilité moderne, pratique et plus confortable au quotidien.',
  'about.systemText': "SUME combine des vélos électriques intelligents, des extras modulaires et une application simple pour s'adapter au travail, à l'école, aux courses et aux déplacements urbains.",
  'about.card3Title': "Pensé pour l'Algérie",
  'about.ctaTitle': 'Aidez-nous à préparer le lancement de SUME.',
  'community.text': 'Partagez ce qui devrait exister, ce qui doit être amélioré et ce dont les utilisateurs en Algérie ont vraiment besoin.',
  'community.guideTitle': 'Les retours utiles pour SUME.',
  'community.qaLabel': 'Questions-réponses',
  'support.title': 'Aidez à financer une façon plus propre et plus accessible de se déplacer en ville.',
  'support.text': 'Nous cherchons des soutiens de la première heure, des partenaires pilotes et des alliés stratégiques pour faire passer SUME du concept au terrain.',
  'support.directTitle': "Besoin d'écrire directement à l'équipe ?",
  'contact.text': 'Que vous représentiez une ville, une entreprise, un campus ou une communauté d’utilisateurs, nous serions ravis de voir comment SUME peut améliorer les trajets urbains.',
  'contact.formTitle': 'Nous dirigerons votre demande vers la bonne personne.',
  'contact.quickTitle': 'Accès utiles dans le prototype.',
  'contact.quick1': 'Partager un retour utilisateur dans le sondage',
  'contact.quick2': 'Contribuer avec des suggestions produit',
  'contact.quick3': 'Discuter financement ou soutien pilote',
  'messages.ownerLoginSuccess': 'Accès propriétaire autorisé.',
  'messages.ownerLoginError': 'Identifiants propriétaire incorrects.',
  'messages.ownerLogout': 'Session propriétaire fermée.',
  'messages.adminCredentialSaved': 'Les identifiants admin ont été enregistrés.',
  'owner.title': 'Contrôle privé SUME pour les accès admin et la lecture de la demande.',
  'owner.empty': 'Aucun identifiant admin enregistré pour le moment.',
});

Object.assign(TRANSLATIONS.ar, {
  'common.brandCaption': 'يوم جديد',
  'nav.stations': 'المحطات',
  'landing.homeTitlePrefix': 'تنقّل مع',
  'landing.fleetTitle': 'تعرّف على أسطول SUME.',
  'landing.fleetClassico': 'دراجة للمدينة',
  'landing.fleetElectro': 'دراجة كهربائية',
  'landing.fleetGlide': 'سكوتر كهربائي',
  'landing.homeAbout': 'من نحن',
  'nav.downloadApp': 'حمّل التطبيق',
  'nav.riderAccount': 'إنشاء حساب',
  'account.title': 'حساب SUME',
  'account.text': 'هذا نموذج أولي. تُحفظ الحسابات في هذا المتصفح. استخدم كلمة مرور تجريبية.',
  'account.appLink': 'تعرّف على تطبيق SUME',
  'account.login': 'تسجيل الدخول',
  'account.email': 'البريد الإلكتروني',
  'account.password': 'كلمة المرور',
  'account.create': 'إنشاء حساب راكب',
  'account.signedIn': 'تم تسجيل الدخول',
  'account.logout': 'تسجيل الخروج',
  'account.invalid': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  'account.unavailable': 'لا يمكن تسجيل هذا البريد الإلكتروني. جرّب تسجيل الدخول.',
  'account.storageError': 'الوصول إلى الحساب غير متاح في هذا المتصفح.',
  'landing.heroPhoto': 'دراجات وسكوتر SUME على الواجهة البحرية للجزائر العاصمة',
  'nav.contact': 'تواصل معنا',
  'nav.supportAction': 'ادعمنا',
  'footer.title': 'يوم جديد للتنقل الحضري.',
  'footer.text': 'مستقبل أنظف وأهدأ وأكثر قرباً للدراجات الكهربائية في المدن الجزائرية.',
  'footer.note': 'مصمم للرحلة القادمة، لا للصفحة القادمة فقط.',
  'messages.adminLoginSuccess': 'تم السماح بالدخول إلى لوحة الإدارة.',
  'landing.appLabel': 'معاينة التطبيق',
  'landing.appTitle': 'كل SUME في جيبك.',
  'landing.appPoint1': 'اعثر على أقرب محطة',
  'landing.appPoint2': 'اختر النموذج المناسب',
  'landing.appPoint3': 'أضف ملحقات لرحلتك',
  'landing.appPoint4': 'احجز خلال ثوانٍ',
  'landing.appSlogan': 'من أجل حياة جديدة',
  'landing.stationPhotos': 'صور المحطات',
  'landing.stationPrevious': 'الصورة السابقة',
  'landing.stationNext': 'الصورة التالية',
  'landing.stationPause': 'إيقاف عرض الصور مؤقتًا',
  'landing.stationPlay': 'تشغيل عرض الصور',
  'landing.storeNote': 'روابط التنزيل المباشر ستتوفر لاحقًا.',
  'landing.launchLabel': 'الإطلاق الأول',
  'landing.launchTitle': 'الجزائر العاصمة هي نقطة البداية.',
  'landing.launchText': 'استكشف أولى المحطات المخطط لها عند الإطلاق.',
  'landing.footerText': 'SUME شبكة التنقل الهادئ في الجزائر العاصمة. نتحرك معاً نحو مدينة أكثر خضرة وترابطاً.',
  'landing.footerNavigation': 'التنقل',
  'landing.footerResources': 'الموارد',
  'landing.footerFaq': 'الأسئلة الشائعة',
  'landing.footerSafety': 'السلامة',
  'landing.footerPrivacy': 'الخصوصية',
  'landing.footerTerms': 'شروط الاستخدام',
  'landing.footerTeamAccess': 'دخول الفريق',
  'landing.footerTeamText': 'لوحات الإدارة والمالك لبيانات المحطات ونتائج الاستبيان وجهات الشراكة.',
  'landing.footerAdminLogin': 'دخول الإدارة',
  'landing.footerOwnerSpace': 'مساحة المالك',
  'landing.footerRights': 'SUME. جميع الحقوق محفوظة.',
  'landing.footerMade': 'صُنع في الجزائر العاصمة',
  'app.ready': 'SUME جاهز',
  'app.swipe': 'اسحب نحو رحلتك القادمة',
  'app.nearestStation': 'أقرب محطة',
  'app.open': 'افتح SUME',
  'models.text': 'كل نموذج يتبع هوية SUME البصرية: خلفية ليلية عميقة، حواف ناعمة، تفاصيل سماوية وصور منتج بارزة.',
  'models.electroText': 'مساعدة كهربائية سلسة وتصميم ذكي. مصمم للمدينة ومناسب للجميع.',
  'survey.title': 'ساعدنا على تكييف SUME مع السوق الجزائري.',
  'survey.text': 'نجمع احتياجات المستخدمين الحقيقية حول السعر والإضافات والعادات وكيف يمكن أن يدخل SUME في الحياة اليومية.',
  'survey.category.worker': 'موظف',
  'survey.priceLabel': 'كم يمكنك أن تدفع مقابل الرحلة؟',
  'survey.replaceLabel': 'هل يمكن أن يعوض SUME النقل العمومي بالنسبة إليك؟',
  'survey.mapHint': 'أبقِ الأمر بسيطاً: أضف فقط النقاط الأهم في تنقلك اليومي.',
  'survey.sideItem1': 'آراء الأسعار تساعدنا على تشكيل عرض مناسب للسوق الجزائري.',
  'about.title': 'يبني SUME يوماً جديداً للتنقل الحضري.',
  'about.ctaLabel': 'انضم إلى يوم جديد',
  'community.formTitle': 'أخبرنا بما يجعل SUME أفضل.',
  'community.qaLabel': 'الأسئلة والأجوبة',
  'support.title': 'ساعد في تمويل طريقة أنظف وأكثر قرباً للتنقل داخل المدينة.',
  'contact.badge': 'تواصل معنا',
  'contact.quickTitle': 'مسارات مفيدة داخل النموذج.',
  'owner.title': 'تحكم خاص في SUME لإدارة الوصول ومراجعة الطلب.',
});

const OPTION_LABELS = {
  category: {
    student: { en: 'Student', fr: 'Etudiant', ar: 'طالب' },
    worker: { en: 'Worker', fr: 'Travailleur', ar: 'عامل' },
    retired: { en: 'Retired', fr: 'Retraite', ar: 'متقاعد' },
    freelancer: { en: 'Freelancer', fr: 'Freelance', ar: 'مستقل' },
    other: { en: 'Other', fr: 'Autre', ar: 'أخرى' },
  },
  ageRange: {
    under18: { en: 'Less than 18', fr: 'Moins de 18 ans', ar: 'أقل من 18' },
    '18to24': { en: '18 to 24', fr: '18 a 24 ans', ar: 'من 18 إلى 24' },
    '25to34': { en: '25 to 34', fr: '25 a 34 ans', ar: 'من 25 إلى 34' },
    '35to49': { en: '35 to 49', fr: '35 a 49 ans', ar: 'من 35 إلى 49' },
    '50plus': { en: '50 and above', fr: '50 ans et plus', ar: '50 فما فوق' },
  },
  bikeUsage: {
    daily: { en: 'Daily', fr: 'Quotidiennement', ar: 'يومياً' },
    weekly: { en: 'Weekly', fr: 'Chaque semaine', ar: 'أسبوعياً' },
    monthly: { en: 'Monthly', fr: 'Chaque mois', ar: 'شهرياً' },
    never: { en: 'Never', fr: 'Jamais', ar: 'أبداً' },
  },
  ridePrice: {
    '100to200': { en: '100 to 200 DZD', fr: '100 a 200 DZD', ar: 'من 100 إلى 200 دج' },
    '200to400': { en: '200 to 400 DZD', fr: '200 a 400 DZD', ar: 'من 200 إلى 400 دج' },
    '400to700': { en: '400 to 700 DZD', fr: '400 a 700 DZD', ar: 'من 400 إلى 700 دج' },
    '700plus': { en: '700 DZD and more', fr: '700 DZD et plus', ar: '700 دج وأكثر' },
  },
  bikePreference: {
    electric: { en: 'Electric', fr: 'Electrique', ar: 'كهربائية' },
    classic: { en: 'Classic', fr: 'Classique', ar: 'عادية' },
    both: { en: 'Both', fr: 'Les deux', ar: 'كلاهما' },
  },
  equipment: {
    babySeat: { en: 'Baby seat', fr: 'Siege bebe', ar: 'مقعد طفل' },
    storageDeck: { en: 'Storage deck', fr: 'Plateforme de rangement', ar: 'منصة تخزين' },
    frontBasket: { en: 'Front basket', fr: 'Panier avant', ar: 'سلة أمامية' },
    other: { en: 'Other', fr: 'Autre', ar: 'أخرى' },
  },
  purpose: {
    work: { en: 'Work', fr: 'Travail', ar: 'العمل' },
    school: { en: 'School', fr: 'Ecole', ar: 'المدرسة' },
    fitness: { en: 'Fitness', fr: 'Fitness', ar: 'الرياضة' },
    other: { en: 'Other', fr: 'Autre', ar: 'أخرى' },
  },
  replaceTransport: {
    full: { en: 'Yes, completely', fr: 'Oui, completement', ar: 'نعم، بالكامل' },
    partial: { en: 'Yes, partially', fr: 'Oui, partiellement', ar: 'نعم، جزئياً' },
    depends: { en: 'Maybe, depending on conditions', fr: 'Peut-etre, selon les conditions', ar: 'ربما، حسب الظروف' },
    no: { en: 'No', fr: 'Non', ar: 'لا' },
  },
  supportType: {
    angel: { en: 'Early believer', fr: 'Premier soutien', ar: 'داعم مبكر' },
    partner: { en: 'Pilot partner', fr: 'Partenaire pilote', ar: 'شريك تجريبي' },
    pilot: { en: 'Strategic ally', fr: 'Allie strategique', ar: 'حليف استراتيجي' },
  },
};

Object.assign(TRANSLATIONS.fr, {
  'nav.riderAccount': 'Créer un compte',
  'landing.homeAbout': 'Qui sommes-nous ?',
  'landing.fleetTitle': 'Découvrez les vélos et trottinettes SUME',
  'landing.appTitle': 'SUME à portée de main',
  'landing.appPoint1': 'Trouvez la station la plus proche',
  'landing.appPoint2': 'Choisissez votre vélo ou votre trottinette',
  'landing.appPoint3': 'Ajoutez les accessoires dont vous avez besoin',
  'landing.appPoint4': 'Réservez en quelques secondes',
  'landing.launchText': 'Découvrez où ouvriront les premières stations.',
  'landing.footerText': 'SUME facilite les trajets du quotidien à Alger avec des vélos et des trottinettes en libre-service.',
  'about.title': 'Des trajets plus simples à Alger',
  'about.systemLabel': 'Notre offre',
  'about.systemTitle': 'Plusieurs véhicules pour les trajets du quotidien',
  'about.systemText': 'SUME réunit vélos, trottinettes et accessoires dans une seule application, pour aller au travail, à l’école ou faire ses courses.',
  'about.card1Title': 'La simplicité au quotidien',
  'about.card2Title': 'À l’écoute des habitants',
  'about.card2Text': 'Vos réponses et suggestions nous aident à fixer les tarifs, à choisir les emplacements des stations et à sélectionner les équipements.',
  'about.ctaLabel': 'À vous de jouer',
  'community.badge': 'Communauté',
  'community.title': 'Imaginons SUME ensemble',
  'community.text': 'Dites-nous ce qui faciliterait vos déplacements en Algérie : une station près de chez vous, un nouvel accessoire ou une autre idée.',
  'community.formLabel': 'Proposer une idée',
  'community.boardLabel': 'Les idées de la communauté',
  'community.boardTitle': 'Dernières suggestions',
  'community.boardText': 'Retrouvez ici les idées partagées par la communauté.',
  'community.qaTitle': 'Vos questions sur SUME',
  'contact.title': 'Contactez l’équipe SUME',
  'contact.card2Title': 'Téléphone',
  'contact.card3Title': 'Site pilote',
  'contact.card3Text': 'Quartier de l’innovation à Alger, sur rendez-vous',
  'support.title': 'Soutenez la mobilité de proximité à Alger',
  'support.text': 'Nous cherchons des partenaires pour tester et déployer les premières stations SUME à Alger.',
  'support.tier1Title': 'Soutien de la première heure',
  'support.tier1Text': 'Suivez le projet, soutenez son lancement et aidez-nous à comprendre les besoins des habitants.',
  'support.tier2Text': 'Universités, entreprises et acteurs locaux : testons SUME ensemble sur le terrain.',
  'support.tier3Title': 'Partenaire stratégique',
  'support.tier3Text': 'Investisseurs, mécènes et institutions : accompagnez le déploiement de SUME.',
  'support.formLabel': 'Financement et partenariats',
  'survey.badge': 'Enquête mobilité',
  'survey.title': 'Aidez-nous à préparer le lancement de SUME en Algérie',
  'survey.text': 'Parlez-nous de vos trajets, du prix que vous seriez prêt à payer et des équipements qui vous seraient utiles.',
  'survey.equipmentLabel': 'Quels accessoires vous seraient utiles ?',
  'survey.otherLabel': 'Autre équipement',
  'survey.otherPlaceholder': 'Dites-nous ce dont vous avez besoin',
  'survey.price.100to200': '100 à 200 DA',
  'survey.price.200to400': '200 à 400 DA',
  'survey.price.400to700': '400 à 700 DA',
  'survey.price.700plus': '700 DA et plus',
  'survey.age.18to24': '18 à 24 ans',
  'survey.age.25to34': '25 à 34 ans',
  'survey.age.35to49': '35 à 49 ans',
  'survey.replace.full': 'Oui, complètement',
  'survey.replace.depends': 'Peut-être, selon les conditions',
  'survey.categoryLabel': 'Situation',
  'survey.updates': 'Recevoir les nouvelles par e-mail',
  'survey.updatesHint': 'Suivez le lancement, les villes pilotes et les prochaines étapes du projet.',
});

Object.assign(TRANSLATIONS.ar, {
  'landing.fleetTitle': 'اكتشف دراجات وسكوترات SUME',
  'landing.appLabel': 'تطبيق SUME',
  'landing.appTitle': 'تنقّل مع SUME من هاتفك',
  'landing.appPoint1': 'اعثر على أقرب محطة إليك',
  'landing.appPoint2': 'اختر الدراجة أو السكوتر المناسب لك',
  'landing.launchTitle': 'انطلاقتنا من الجزائر العاصمة',
  'landing.launchText': 'تعرّف على مواقع المحطات الأولى.',
  'landing.footerText': 'تسهّل SUME التنقّل اليومي في الجزائر العاصمة بدراجات وسكوترات متاحة للإيجار القصير.',
  'about.title': 'تنقّل أسهل في الجزائر العاصمة',
  'about.systemLabel': 'خدماتنا',
  'about.systemTitle': 'خيارات تناسب تنقّلاتك اليومية',
  'about.systemText': 'اختر دراجة أو سكوترًا وأضف التجهيزات التي تحتاجها من تطبيق واحد، سواء كنت ذاهبًا إلى العمل أو المدرسة أو لقضاء مشاويرك.',
  'about.card1Title': 'تصميم بسيط وعملي',
  'about.card2Title': 'نستمع إلى سكان المدينة',
  'about.card2Text': 'تساعدنا إجاباتكم واقتراحاتكم على تحديد الأسعار واختيار مواقع المحطات والتجهيزات.',
  'about.ctaLabel': 'شاركنا رأيك',
  'about.ctaTitle': 'ساعدنا في التحضير لإطلاق SUME',
  'community.title': 'لنطوّر SUME معًا',
  'community.text': 'أخبرنا بما يسهّل تنقّلك في الجزائر: محطة قريبة، أو تجهيز جديد، أو أي فكرة أخرى.',
  'community.boardLabel': 'أفكار المجتمع',
  'community.boardText': 'تجد هنا الأفكار التي شاركها المستخدمون.',
  'support.title': 'ساهم في تحسين التنقّل في الجزائر العاصمة',
  'support.text': 'نبحث عن شركاء وداعمين لتجربة الخدمة وفتح أولى محطات SUME في العاصمة.',
  'support.tier1Title': 'داعم منذ البداية',
  'support.tier1Text': 'تابع تطوّر المشروع وساعدنا على فهم احتياجات السكان والاستعداد للإطلاق.',
  'support.formLabel': 'التمويل والشراكات',
  'contact.title': 'تواصل مع فريق SUME',
  'contact.card1Title': 'البريد الإلكتروني',
  'contact.card3Title': 'الموقع التجريبي',
  'survey.title': 'ساعدنا في التحضير لإطلاق SUME في الجزائر',
  'survey.text': 'أخبرنا عن تنقّلاتك اليومية والسعر الذي يناسبك والتجهيزات التي تحتاجها.',
  'survey.priceLabel': 'كم يناسبك أن تدفع مقابل الرحلة؟',
  'survey.mapTitle': 'أين تفضّل أن تكون محطات SUME؟',
  'survey.mapText': 'اضغط على الخريطة لتحديد الأماكن التي ترغب في استئجار دراجة منها أو الوصول إليها في الجزائر العاصمة.',
  'survey.mapHint': 'اختر الأماكن التي تقصدها عادةً.',
  'survey.beta': 'أرغب في تجربة الخدمة قبل الإطلاق',
  'survey.betaHint': 'جرّب SUME مبكرًا وشاركنا رأيك قبل الإطلاق.',
});

const accountCopy = {
  'me.title': ['My SUME', 'Mon compte SUME', 'حسابي في SUME'],
  'me.access': ['Account', 'Compte', 'الحساب'],
  'me.skip': ['Skip to content', 'Aller au contenu', 'انتقل إلى المحتوى'],
  'me.loading': ['Checking your session…', 'Vérification de votre session…', 'جارٍ التحقق من جلستك…'],
  'me.signedOut': ['Log in to view your rider profile.', 'Connectez-vous pour consulter votre profil.', 'سجّل الدخول للاطّلاع على ملفك الشخصي.'],
  'me.unavailable': ['Your account is unavailable right now.', 'Votre compte est temporairement indisponible.', 'حسابك غير متاح حاليًا.'],
  'me.retry': ['Try again', 'Réessayer', 'أعد المحاولة'],
  'me.sections': ['Account sections', 'Rubriques du compte', 'أقسام الحساب'],
  'me.profile': ['My profile', 'Mon profil', 'ملفي الشخصي'],
  'me.security': ['Account security', 'Sécurité du compte', 'أمان الحساب'],
  'me.appearance': ['Appearance', 'Apparence', 'المظهر'],
  'me.membership': ['Membership', 'Abonnement', 'الاشتراك'],
  'me.privacy': ['Privacy', 'Confidentialité', 'الخصوصية'],
  'me.help': ['Help and support', 'Aide et assistance', 'المساعدة والدعم'],
  'me.name': ['Display name', 'Nom affiché', 'اسم العرض'],
  'me.email': ['Verified email', 'Adresse e-mail vérifiée', 'البريد الإلكتروني المؤكّد'],
  'me.noName': ['Not set', 'Non renseigné', 'لم يُحدَّد'],
  'me.edit': ['Edit display name', 'Modifier le nom affiché', 'تعديل اسم العرض'],
  'me.save': ['Save', 'Enregistrer', 'حفظ'],
  'me.cancel': ['Cancel', 'Annuler', 'إلغاء'],
  'me.password': ['Change password', 'Modifier le mot de passe', 'تغيير كلمة المرور'],
  'me.language': ['Language on this device', 'Langue sur cet appareil', 'اللغة على هذا الجهاز'],
  'me.theme': ['Theme on this device', 'Thème sur cet appareil', 'المظهر على هذا الجهاز'],
  'me.system': ['System theme', 'Thème du système', 'مظهر النظام'],
  'me.light': ['Light', 'Clair', 'فاتح'],
  'me.dark': ['Dark', 'Sombre', 'داكن'],
  'me.comingSoon': ['Coming soon. No membership or billing is active.', 'Bientôt disponible. Aucun abonnement ni paiement actif.', 'قريبًا. لا توجد اشتراكات أو مدفوعات نشطة.'],
  'me.noMarketing': ['SUME does not collect marketing preferences here yet.', 'SUME ne recueille pas encore de préférences marketing ici.', 'لا تجمع SUME تفضيلات التسويق هنا حاليًا.'],
  'me.cleanup': ['Clear old browser data', 'Effacer les anciennes données du navigateur', 'حذف بيانات المتصفح القديمة'],
  'me.delete': ['Delete account', 'Supprimer le compte', 'حذف الحساب'],
  'me.failed': ['Something went wrong. Try again.', 'Une erreur est survenue. Réessayez.', 'حدث خطأ. حاول مرة أخرى.'],
  'me.saved': ['Display name saved.', 'Nom affiché enregistré.', 'تم حفظ اسم العرض.'],
  'me.invalidName': ['Use a display name between 1 and 80 characters.', 'Saisissez un nom de 1 à 80 caractères.', 'اختر اسم عرض من حرف واحد إلى 80 حرفًا.'],
  'prelaunch.intro': ['Short-term bicycle and electric scooter rentals, in development for Algiers.', 'Un service de location de vélos et de trottinettes électriques de courte durée, en préparation à Alger.', 'نعمل على تطوير خدمة لتأجير الدراجات الهوائية والسكوترات الكهربائية لفترات قصيرة في الجزائر العاصمة.'],
  'prelaunch.appLink': ['App Preview', 'Aperçu de l’application', 'لمحة عن التطبيق'],
  'prelaunch.app': ['The planned SUME app will handle finding and renting vehicles. It is not available to download yet.', 'La future application SUME permettra de trouver et de louer un véhicule. Elle n’est pas encore disponible au téléchargement.', 'سيساعدك تطبيق SUME على العثور على مركبة واستئجارها. التطبيق غير متاح للتنزيل بعد.'],
  'prelaunch.community': ['Follow the project', 'Suivre le projet', 'تابع المشروع'],
  'prelaunch.pilot': ['Proposed pilot', 'Projet pilote envisagé', 'مشروع تجريبي مقترح'],
  'prelaunch.locations': ['Illustrative locations in Algiers. No SUME stations are operating yet.', 'Exemples de lieux à Alger. Aucune station SUME n’est encore en service.', 'أمثلة على مواقع في الجزائر العاصمة. لا توجد محطات SUME قيد التشغيل بعد.'],
  'prelaunch.company': ['SUME is an Algerian micromobility startup developing short-term bicycle and electric scooter rentals. We are planning around everyday trips in Algiers first, with an ambition to serve more Algerian cities over time.', 'SUME est une jeune entreprise algérienne de micromobilité qui prépare un service de location de vélos et de trottinettes électriques de courte durée. Nous partons des trajets du quotidien à Alger, avec l’ambition de desservir d’autres villes algériennes à terme.', 'SUME شركة جزائرية ناشئة في مجال التنقّل الخفيف، تطوّر خدمة لتأجير الدراجات الهوائية والسكوترات الكهربائية لفترات قصيرة. نبدأ من احتياجات التنقّل اليومي في العاصمة، ونطمح إلى خدمة مدن جزائرية أخرى مع الوقت.'],
  'prelaunch.solution': ['More options for short city trips.', 'Plus de choix pour les petits trajets en ville.', 'خيارات أكثر للمشاوير القصيرة في المدينة.'],
  'prelaunch.solutionText': ['Short trips to class, work and errands do not always need a car. We are exploring a city bike, an electric bike and an electric scooter so people can choose the ride that suits their trip.', 'Aller en cours, au travail ou faire quelques courses ne nécessite pas toujours une voiture. Nous étudions trois options : un vélo de ville, un vélo électrique et une trottinette électrique.', 'لا تتطلّب كل رحلة إلى الجامعة أو العمل أو لقضاء الحاجات سيارة. ندرس ثلاثة خيارات: دراجة مدينة ودراجة كهربائية وسكوتر كهربائي.'],
  'prelaunch.faq': ['Frequently asked questions', 'Questions fréquentes', 'الأسئلة الشائعة'],
  'prelaunch.partnerships': ['Partnerships', 'Partenariats', 'الشراكات'],
  'prelaunch.contactNote': ['SUME is in prelaunch. The website is not accepting support, press, or partnership messages yet.', 'SUME est en préparation. Le site ne reçoit pas encore de demandes d’assistance, de presse ou de partenariat.', 'SUME في مرحلة ما قبل الإطلاق. لا يستقبل الموقع بعد طلبات الدعم أو الرسائل الصحفية أو طلبات الشراكة.'],
  'prelaunch.supportNote': ['SUME is not accepting donations, payments, or financial pledges. Learn about the project and the partnerships we are exploring.', 'SUME n’accepte ni dons, ni paiements, ni promesses de financement. Découvrez le projet et les pistes de partenariat que nous explorons.', 'لا تقبل SUME تبرّعات أو مدفوعات أو تعهّدات مالية. تعرّف على المشروع وفرص التعاون التي ندرسها.'],
  'prelaunch.communityNote': ['SUME is developing a short-trip rental service for Algiers. Research and public submissions are not open yet.', 'SUME prépare un service de location pour les courts trajets à Alger. Le sondage et les contributions du public ne sont pas encore ouverts.', 'تطوّر SUME خدمة تأجير للتنقّلات القصيرة في الجزائر العاصمة. الاستبيان والمساهمات العامة غير متاحة بعد.'],
  'prelaunch.isOpen': ['Can I book a ride?', 'Puis-je réserver un trajet ?', 'هل يمكنني حجز رحلة؟'],
  'prelaunch.notOpen': ['No. SUME is still developing the service. Rides and reservations are not available on this website.', 'Non. Le service est encore en préparation. Ce site ne propose ni trajet ni réservation.', 'لا. ما زالت الخدمة قيد التطوير. الرحلات والحجوزات غير متاحة على هذا الموقع.'],
  'prelaunch.where': ['Where is SUME starting?', 'Où SUME prévoit-elle de démarrer ?', 'أين ستبدأ SUME؟'],
  'prelaunch.algiers': ['Algiers is our proposed starting point. Station locations and launch dates have not been announced.', 'Alger est notre point de départ envisagé. Les emplacements des stations et les dates de lancement n’ont pas été annoncés.', 'الجزائر العاصمة هي نقطة البداية المقترحة. لم نعلن مواقع المحطات أو مواعيد الإطلاق بعد.'],
  'prelaunch.helpQuestion': ['Can I submit feedback now?', 'Puis-je donner mon avis dès maintenant ?', 'هل يمكنني إرسال ملاحظاتي الآن؟'],
  'prelaunch.noFeedback': ['Not yet. We intend to open research and feedback when we can collect and handle submissions securely.', 'Pas encore. Nous ouvrirons le sondage et les contributions lorsque nous pourrons les recueillir et les traiter de façon sécurisée.', 'ليس بعد. نعتزم فتح الاستبيان واستقبال الملاحظات عندما يصبح جمع المساهمات ومعالجتها آمنًا.'],
  'prelaunch.partnersNote': ['We are exploring what a future Algiers pilot could look like with universities, municipalities, businesses, and community organizations.', 'Nous étudions les possibilités d’un futur pilote à Alger avec les universités, les communes, les entreprises et les associations.', 'ندرس إمكانات مشروع تجريبي في الجزائر العاصمة مع الجامعات والبلديات والشركات والجمعيات.'],
  'prelaunch.partnerScope': ['Areas for collaboration', 'Pistes de collaboration', 'مجالات التعاون'],
  'prelaunch.campus': ['Campus and workplace access', 'Accès aux campus et lieux de travail', 'الوصول إلى الجامعات وأماكن العمل'],
  'prelaunch.campusText': ['Explore how shared rides could connect campuses, workplaces and nearby transit.', 'Étudier comment les véhicules partagés pourraient relier les campus, les lieux de travail et les transports à proximité.', 'دراسة كيف يمكن للتنقّل المشترك أن يربط الجامعات وأماكن العمل بوسائل النقل القريبة.'],
  'prelaunch.cities': ['Cities and public space', 'Villes et espace public', 'المدن والفضاء العام'],
  'prelaunch.citiesText': ['Explore where a future pilot might fit and how to plan for safe, accessible parking.', 'Repérer les lieux adaptés à un futur pilote et prévoir un stationnement sûr et accessible.', 'دراسة المواقع المناسبة لمشروع تجريبي والتخطيط لمواقف آمنة يسهل الوصول إليها.'],
  'prelaunch.partnersClosed': ['Applications are not open. No partnerships or pilot locations are announced here.', 'Les candidatures ne sont pas ouvertes. Aucun partenariat ni site pilote n’est annoncé ici.', 'باب التقديم غير مفتوح. لم نعلن شراكات أو مواقع تجريبية هنا.'],
  'prelaunch.memberNote': ['SUME is exploring membership for people who make regular short trips. Plans, prices and benefits have not been announced.', 'SUME étudie des abonnements pour les trajets courts et réguliers. Les formules, tarifs et avantages n’ont pas été annoncés.', 'تدرس SUME اشتراكات لمن يتنقّلون بانتظام لمسافات قصيرة. لم نعلن الباقات أو الأسعار أو المزايا بعد.'],
  'prelaunch.memberStatus': ['Coming soon', 'Bientôt disponible', 'قريبًا'],
  'prelaunch.memberTerms': ['Plan intervals, included rides, cancellation and billing terms will be published before any plan becomes available.', 'La durée des abonnements, les trajets inclus et les conditions de résiliation et de facturation seront publiés avant toute mise en service.', 'سننشر مدد الاشتراك والرحلات المشمولة وشروط الإلغاء والفوترة قبل إتاحة أي باقة.'],
  'prelaunch.footer': ['SUME is an Algerian micromobility startup preparing a short-trip rental service.', 'SUME est une jeune entreprise algérienne de micromobilité qui prépare un service de location pour les courts trajets.', 'SUME شركة جزائرية ناشئة في مجال التنقّل الخفيف، تُحضّر خدمة تأجير للمشاوير القصيرة.'],
};
['en', 'fr', 'ar'].forEach((language, index) => {
  for (const [key, values] of Object.entries(accountCopy)) TRANSLATIONS[language][key] = values[index];
});

document.addEventListener('sume:account-copy', ({ detail }) => {
  const { node, key } = detail;
  node.dataset.i18n = key;
  node.textContent = translate(key);
});

document.addEventListener('DOMContentLoaded', () => {
  renderSiteChrome();
  void import('./account-nav.js').catch(() => {
    document.querySelectorAll('[data-session-link]').forEach((link) => { link.hidden = false; });
  });
  applySavedPreferences();
  bindControls();
  bindBikeComparison();
  bindLandingModels();
  bindStationGallery();
  bindVehicleHotspots();
  bindPageTransitions();
  initRevealAnimations();
  initCounters();
  bindAdminHotspotMap();
  bindSurveyForm();
  bindAdminControls();
  bindOwnerAccessManager();
  refreshInterface();
  requestAnimationFrame(() => document.body.classList.add('is-ready'));
});

function seedPrototypeData() {
  if (readJson(STORAGE_KEYS.seeded, false)) {
    return;
  }

  writeJson(STORAGE_KEYS.surveys, [
    {
      id: 'survey-seed-1',
      createdAt: '2026-03-12T09:10:00.000Z',
      name: 'Leila B.',
      email: 'leila@example.com',
      category: 'student',
      ageRange: '18to24',
      bikeUsage: 'weekly',
      ridePrice: '200to400',
      bikePreference: 'electric',
      equipment: ['frontBasket'],
      purpose: 'school',
      replaceTransport: 'depends',
      suggestion: 'More docks near universities.',
      betaTester: true,
      receiveUpdates: true,
    },
    {
      id: 'survey-seed-2',
      createdAt: '2026-03-14T15:40:00.000Z',
      name: 'Karim T.',
      email: 'karim@example.com',
      category: 'worker',
      ageRange: '25to34',
      bikeUsage: 'daily',
      ridePrice: '400to700',
      bikePreference: 'both',
      equipment: ['storageDeck', 'frontBasket'],
      purpose: 'work',
      replaceTransport: 'partial',
      suggestion: 'Corporate subscriptions would help.',
      betaTester: true,
      receiveUpdates: false,
    },
    {
      id: 'survey-seed-3',
      createdAt: '2026-03-16T11:00:00.000Z',
      name: 'Meriem R.',
      email: 'meriem@example.com',
      category: 'freelancer',
      ageRange: '35to49',
      bikeUsage: 'monthly',
      ridePrice: '100to200',
      bikePreference: 'electric',
      equipment: ['babySeat'],
      purpose: 'other',
      replaceTransport: 'depends',
      suggestion: 'Family safety kit matters.',
      betaTester: false,
      receiveUpdates: true,
    },
  ]);

  writeJson(STORAGE_KEYS.suggestions, [
    {
      id: 'idea-seed-1',
      createdAt: '2026-03-11T10:20:00.000Z',
      name: 'Amina',
      topic: 'University station',
      message: 'Place the first pilot docking zone near universities so students can test short urban trips daily.',
    },
    {
      id: 'idea-seed-2',
      createdAt: '2026-03-13T11:05:00.000Z',
      name: 'Yacine',
      topic: 'Safer evening riding',
      message: 'Add stronger side lights and safer evening routing inside the app.',
    },
  ]);

  writeJson(STORAGE_KEYS.supporters, [
    {
      id: 'support-seed-1',
      createdAt: '2026-03-10T13:15:00.000Z',
      name: 'North Campus Lab',
      email: 'mobility@northcampus.example',
      supportType: 'partner',
      message: 'Interested in a small student pilot with shared docking on campus.',
    },
  ]);

  writeJson(STORAGE_KEYS.contacts, []);
  writeJson(STORAGE_KEYS.adminSession, false);
  writeJson(STORAGE_KEYS.seeded, true);
}

function renderSiteChrome() {
  const page = document.body.dataset.page || 'home';
  const headerHost = document.querySelector('[data-site-header]');
  const footerHost = document.querySelector('[data-site-footer]');
  const homeHref = page === 'home' ? '#accueil' : 'index.html#accueil';
  const appHref = page === 'home' ? '#app' : 'index.html#app';

  if (headerHost) {
    headerHost.innerHTML = `
      <header class="site-header site-header--landing">
        <div class="nav-shell nav-shell--landing">
          <a class="brand brand-main brand-main--landing" href="${homeHref}" aria-label="SUME home">
            ${renderWordmark()}
          </a>
          <button class="mobile-menu-toggle mobile-menu-toggle--landing" type="button" data-menu-toggle aria-expanded="false" aria-controls="site-navigation" data-i18n="nav.menu">Menu</button>
          <nav class="nav-center nav-center--landing" id="site-navigation" data-menu-panel>
            ${renderNavLink(homeHref, 'home', 'nav.home', 'Home', page)}
            ${renderNavLink('models.html', 'models', 'nav.models', 'Models', page)}
            ${renderNavLink('survey.html', 'survey', 'nav.survey', 'Survey', page)}
            ${renderNavLink('community.html', 'community', 'nav.community', 'Community', page)}
            ${renderNavLink('about.html', 'about', 'nav.about', 'About', page)}
            <a class="nav-link nav-link--landing nav-mobile-action" href="${appHref}" data-i18n="prelaunch.appLink">App Preview</a>
            <a class="nav-link nav-link--landing nav-mobile-action" href="account.html" data-session-link data-i18n="me.access" hidden>Account</a>
          </nav>
          <div class="nav-right nav-right--landing">
            <div class="control-strip control-strip--simple">
              <div class="language-dropdown" data-language-dropdown>
                <button class="language-dropdown__trigger" type="button" data-language-toggle aria-expanded="false" aria-controls="site-languages" aria-label="Language" data-i18n-aria-label="nav.language">
                  <bdi data-language-current>EN</bdi>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                </button>
                <div class="language-dropdown__panel" id="site-languages" data-language-panel inert>
                  <button class="lang-button" type="button" data-lang-button="system" data-i18n="nav.systemLanguage">Device language</button>
                  <button class="lang-button" type="button" data-lang-button="en" lang="en">English</button>
                  <button class="lang-button" type="button" data-lang-button="fr" lang="fr">Français</button>
                  <button class="lang-button" type="button" data-lang-button="ar" lang="ar" dir="rtl">العربية</button>
                </div>
              </div>
              <button class="theme-toggle theme-toggle--simple" type="button" data-theme-toggle aria-label="Change theme">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path class="theme-toggle__sun" d="M12 5.2v-2M12 20.8v-2M5.2 12h-2M20.8 12h-2M7.2 7.2 5.8 5.8M18.2 18.2l-1.4-1.4M16.8 7.2l1.4-1.4M5.8 18.2l1.4-1.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"></path>
                  <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.7"></circle>
                </svg>
              </button>
            </div>
            <a class="button button-accent support-button" href="${appHref}" data-i18n="prelaunch.appLink">App Preview</a>
            <a class="button button-secondary nav-account-button" href="account.html" data-session-link data-i18n="me.access" hidden>Account</a>
            <div class="account-disclosure" data-account-disclosure>
              <span class="account-disclosure__slot" data-session-loading aria-hidden="true"></span>
              <button class="button button-secondary account-disclosure__trigger" type="button" data-account-trigger aria-expanded="false" aria-controls="site-account" data-i18n-aria-label="me.title" aria-label="My SUME" hidden>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1"/></svg>
              </button>
              <div class="account-disclosure__panel" id="site-account" data-account-panel hidden>
                <a href="me.html#profile" data-rider-link data-i18n="me.profile">My profile</a>
                <a href="account.html#account-session" data-i18n="me.security">Account security</a>
                <a href="me.html#language" data-rider-link data-i18n="nav.language">Language</a>
                <a href="me.html#appearance" data-rider-link data-i18n="me.appearance">Appearance</a>
                <a href="me.html#membership" data-rider-link data-i18n="me.membership">Membership</a>
                <a href="contact.html" data-i18n="me.help">Help and support</a>
                <button type="button" data-nav-logout data-i18n="account.logout">Log Out</button>
                <p role="status" class="account-disclosure__error" data-nav-error hidden data-i18n="me.failed">Something went wrong. Try again.</p>
              </div>
            </div>
          </div>
        </div>
      </header>
    `;
  }

  if (footerHost) {
    footerHost.innerHTML = `
      <footer class="site-footer site-footer--landing" id="site-contact">
        <div class="site-footer-shell landing-footer-shell footer-contact-shell reveal">
          <div class="landing-footer-brand">
            <div class="footer-logo footer-logo--landing">${renderWordmark()}</div>
            <p data-i18n="prelaunch.footer">SUME is an Algerian micromobility startup preparing a short-trip rental service.</p>
          </div>
          <div class="landing-footer-links">
            <div>
              <h3 data-i18n="landing.footerNavigation">Navigation</h3>
              <a href="${homeHref}" data-i18n="nav.home">Home</a>
              <a href="models.html" data-i18n="nav.models">Models</a>
              <a href="survey.html" data-i18n="nav.survey">Survey</a>
              <a href="about.html" data-i18n="nav.about">About</a>
              <a href="community.html" data-i18n="nav.community">Community</a>
              <a href="partnerships.html" data-i18n="prelaunch.partnerships">Partnerships</a>
              <a href="membership.html" data-i18n="me.membership">Membership</a>
            </div>
            <div>
              <h3 data-i18n="landing.footerResources">Resources</h3>
              <a href="community.html#faq" data-i18n="landing.footerFaq">FAQ</a>
              <a href="support.html" data-i18n="support.badge">Support SUME</a>
              <a href="contact.html" data-i18n="nav.contact">Contact</a>
            </div>
          </div>
          <div class="landing-footer-meta">
            <span>© <span id="footer-year"></span> <span data-i18n="landing.footerRights">SUME. All rights reserved.</span></span>
            <span data-i18n="landing.footerMade">Made in Algiers</span>
          </div>
        </div>
      </footer>
    `;
  }

}

function renderNavLink(href, pageKey, translationKey, fallback, currentPage) {
  const activeClass = currentPage === pageKey ? ' is-active' : '';
  const currentAttribute = currentPage === pageKey ? ' aria-current="page"' : '';
  return `<a class="nav-link${activeClass}" href="${href}"${currentAttribute} data-i18n="${translationKey}">${fallback}</a>`;
}

function renderWordmark() {
  return `
    <span class="brand-mark" aria-hidden="true">
      <img class="sume-wordmark" src="assets/sume-logo-transparent.png" alt="" loading="eager" draggable="false" />
    </span>
  `;
}

function renderMarkIcon() {
  return `
    <img class="intro-bike intro-logo" src="assets/sume-logo-official.png" alt="SUME" loading="eager" draggable="false" />
  `;
}

function renderSocialIcon(platform) {
  if (platform === 'instagram') {
    return `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4.2" y="4.2" width="15.6" height="15.6" rx="4.6" fill="none" stroke="currentColor" stroke-width="2"></rect>
        <circle cx="12" cy="12" r="3.6" fill="none" stroke="currentColor" stroke-width="2"></circle>
        <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor"></circle>
      </svg>
    `;
  }
  if (platform === 'tiktok') {
    return `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14.4 4.5 C15.1 6.2 16.4 7.4 18.4 7.7 V10.2 C17.1 10.1 15.8 9.7 14.7 8.9 V15.4 C14.7 18.4 12.3 20.6 9.5 20.6 C6.8 20.6 4.6 18.6 4.6 15.9 C4.6 13 6.9 11 9.8 11 C10.2 11 10.5 11 10.9 11.1 V13.7 C10.6 13.6 10.3 13.5 10 13.5 C8.5 13.5 7.3 14.5 7.3 15.9 C7.3 17.4 8.5 18.2 9.6 18.2 C11 18.2 12.1 17.1 12.1 15.3 V4.5 Z" fill="currentColor"></path>
      </svg>
    `;
  }
  if (platform === 'facebook') {
    return `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M13.5 8.2 H16.2 V5.1 H13.6 C10.9 5.1 9.4 6.7 9.4 9.4 V11.8 H7 V14.9 H9.4 V20 H12.8 V14.9 H15.8 L16.3 11.8 H12.8 V9.8 C12.8 8.9 13.1 8.2 13.5 8.2 Z" fill="currentColor"></path>
      </svg>
    `;
  }
  return `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6.3 7.3 C6.3 6.2 7.2 5.3 8.3 5.3 H15.7 C16.8 5.3 17.7 6.2 17.7 7.3 V16.7 C17.7 17.8 16.8 18.7 15.7 18.7 H8.3 C7.2 18.7 6.3 17.8 6.3 16.7 Z" fill="none" stroke="currentColor" stroke-width="2"></path>
      <path d="M9.4 10.2 V14.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
      <circle cx="9.4" cy="8" r="1" fill="currentColor"></circle>
      <path d="M13 14.8 V12.1 C13 10.9 13.7 10.1 14.9 10.1 C16 10.1 16.6 10.8 16.6 12.1 V14.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
    </svg>
  `;
}

function renderIntroOverlay() {
  if (document.body.dataset.page !== 'home') {
    return;
  }

  const overlay = document.createElement('div');
  overlay.className = 'intro-overlay';
  overlay.innerHTML = `
    <div class="intro-mark">
      <div class="intro-mark__icon">${renderMarkIcon()}</div>
    </div>
  `;

  document.body.classList.add('has-intro');
  document.body.appendChild(overlay);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealDelay = reducedMotion ? 80 : 240;
  const dockDelay = reducedMotion ? 420 : 1650;
  const removeDelay = reducedMotion ? 900 : 2450;

  window.setTimeout(() => overlay.classList.add('is-revealed'), revealDelay);
  window.setTimeout(() => overlay.classList.add('is-docking'), dockDelay);
  window.setTimeout(() => {
    overlay.remove();
    document.body.classList.remove('has-intro');
  }, removeDelay);
}

function applySavedPreferences() {
  setTheme(readRaw(STORAGE_KEYS.theme) || 'dark', false);
  setLanguage(readRaw(STORAGE_KEYS.language) || 'system', false);
  window.addEventListener('languagechange', () => {
    if (!['en', 'fr', 'ar'].includes(readRaw(STORAGE_KEYS.language))) setLanguage('system', false);
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (readRaw(STORAGE_KEYS.theme) === 'system') setTheme('system', false);
  });
  document.addEventListener('sume:preferences', ({ detail }) => {
    if (['en', 'fr', 'ar', 'system'].includes(detail?.language)) setLanguage(detail.language, true);
    if (['light', 'dark', 'system'].includes(detail?.theme)) setTheme(detail.theme, true);
  });
}

function getDeviceLanguage() {
  return [...(navigator.languages || []), navigator.language]
    .map((locale) => (locale || '').toLowerCase().split('-')[0])
    .find((locale) => ['en', 'fr', 'ar'].includes(locale)) || 'en';
}

function bindControls() {
  const themeButton = document.querySelector('[data-theme-toggle]');
  const menuButton = document.querySelector('[data-menu-toggle]');
  const menuPanel = document.querySelector('[data-menu-panel]');
  const language = document.querySelector('[data-language-dropdown]');
  const languageToggle = language?.querySelector('[data-language-toggle]');
  const languagePanel = language?.querySelector('[data-language-panel]');

  function setLanguageMenu(open) {
    languageToggle.setAttribute('aria-expanded', String(open));
    languagePanel.inert = !open;
  }

  if (themeButton) {
    themeButton.addEventListener('click', () => {
      setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true);
    });
  }

  document.querySelectorAll('[data-lang-button]').forEach((button) => {
    button.addEventListener('click', () => {
      setLanguage(button.dataset.langButton || 'en', true);
      languageToggle?.focus();
      if (language) setLanguageMenu(false);
    });
  });

  if (language) {
    languageToggle.addEventListener('click', () => setLanguageMenu(languagePanel.inert));
    language.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !languagePanel.inert) {
        languageToggle.focus();
        setLanguageMenu(false);
      }
    });
    language.addEventListener('focusout', (event) => {
      if (!language.contains(event.relatedTarget)) setLanguageMenu(false);
    });
    document.addEventListener('click', (event) => {
      if (!language.contains(event.target)) setLanguageMenu(false);
    });
  }

  if (menuButton && menuPanel) {
    const setMenu = (open) => {
      menuPanel.classList.toggle('is-open', open);
      menuButton.setAttribute('aria-expanded', String(open));
    };
    menuButton.addEventListener('click', () => setMenu(!menuPanel.classList.contains('is-open')));
    menuPanel.addEventListener('click', (event) => {
      if (event.target.closest('a[href]')) setMenu(false);
    });
    document.addEventListener('click', (event) => {
      if (!menuPanel.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !menuPanel.classList.contains('is-open')) return;
      setMenu(false);
      menuButton.focus();
    });
  }
}

function bindBikeComparison() {
  document.querySelectorAll('[data-bike-comparison]').forEach((comparison) => {
    const buttons = Array.from(comparison.querySelectorAll('.bike-switch [data-bike-select]'));
    const addonButtons = Array.from(comparison.querySelectorAll('[data-rear-addon-select]'));
    const cards = Array.from(comparison.querySelectorAll('[data-model-card]'));
    if (!buttons.length) {
      return;
    }

    buttons.forEach((button) => {
      button.addEventListener('click', () => {
        comparison.dataset.bikeMode = button.dataset.bikeSelect || 'classico';
        syncBikeComparison(comparison);
      });
    });

    addonButtons.forEach((button) => {
      button.addEventListener('click', () => {
        comparison.dataset.rearAddon = button.dataset.rearAddonSelect || 'seat';
        syncBikeComparison(comparison);
      });
    });

    cards.forEach((card) => {
      const mode = card.dataset.modelCard;
      if (!mode) {
        return;
      }

      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.addEventListener('click', () => {
        comparison.dataset.bikeMode = mode;
        syncBikeComparison(comparison);
      });
      card.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          comparison.dataset.bikeMode = mode;
          syncBikeComparison(comparison);
        }
      });
    });

    syncBikeComparison(comparison);
  });
}

function bindVehicleHotspots() {
  document.querySelectorAll('.vehicle-hotspot[data-target-part]').forEach((hotspot) => {
    const pane = hotspot.closest('.bike-pane');
    const targetPart = hotspot.dataset.targetPart;
    if (!pane || !targetPart) {
      return;
    }

    const targets = Array.from(pane.querySelectorAll(`.vehicle-part--${targetPart}`));
    if (!targets.length) {
      return;
    }

    const setHighlight = (isActive) => {
      targets.forEach((target) => target.classList.toggle('is-highlighted', isActive));
    };

    hotspot.addEventListener('mouseenter', () => setHighlight(true));
    hotspot.addEventListener('mouseleave', () => setHighlight(false));
    hotspot.addEventListener('focus', () => setHighlight(true));
    hotspot.addEventListener('blur', () => setHighlight(false));
  });
}

function bindLandingModels() {
  const cards = Array.from(document.querySelectorAll('[data-landing-model]'));
  if (!cards.length) {
    return;
  }

  const setActiveModel = (model) => {
    cards.forEach((card) => {
      const isActive = card.dataset.landingModel === model;
      card.classList.toggle('is-active', isActive);
      card.setAttribute('aria-pressed', String(isActive));
    });

  };

  cards.forEach((card) => {
    const model = card.dataset.landingModel;
    if (!model) {
      return;
    }

    card.addEventListener('mouseenter', () => setActiveModel(model));
    card.addEventListener('focus', () => setActiveModel(model));
    card.addEventListener('click', () => setActiveModel(model));
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setActiveModel(model);
      }
    });
  });
}

function bindStationGallery() {
  const gallery = document.querySelector('[data-station-gallery]');
  if (!gallery) return;

  const viewport = gallery.querySelector('.station-gallery__viewport');
  const slides = Array.from(gallery.querySelectorAll('[data-station-slide]'));
  const pins = Array.from(document.querySelectorAll('[data-launch-pin]'));
  const play = gallery.querySelector('[data-station-play]');
  const count = gallery.querySelector('[data-station-count]');
  const announcement = gallery.querySelector('[data-station-announcement]');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hover = window.matchMedia('(hover: hover)');
  let index = 0;
  let timer;
  let playing = !motion.matches;
  let visible = false;
  let touchStart;

  function schedule() {
    window.clearTimeout(timer);
    if (playing && visible && !document.hidden && !touchStart
        && !gallery.matches(':focus-within') && !(hover.matches && gallery.matches(':hover'))) {
      timer = window.setTimeout(() => show(index + 1), 5500);
    }
  }

  function show(next, announce = false) {
    index = (next + slides.length) % slides.length;
    const active = slides[index];
    gallery.style.setProperty('--station-offset', `${index * -100}%`);
    slides.forEach((slide) => {
      slide.inert = slide !== active;
      slide.setAttribute('aria-hidden', String(slide !== active));
    });
    pins.forEach((pin) => {
      const selected = pin.dataset.launchPin === active.dataset.stationSlide;
      pin.classList.toggle('is-active', selected);
      pin.setAttribute('aria-pressed', String(selected));
    });
    count.textContent = `${index + 1} / ${slides.length}`;
    if (announce) announcement.textContent = active.querySelector('strong').textContent;
    schedule();
  }

  function setPlaying(value) {
    playing = value;
    gallery.querySelector('[data-station-pause-icon]').toggleAttribute('hidden', !playing);
    gallery.querySelector('[data-station-play-icon]').toggleAttribute('hidden', playing);
    play.dataset.i18nAriaLabel = playing ? 'landing.stationPause' : 'landing.stationPlay';
    const label = translate(play.dataset.i18nAriaLabel);
    play.setAttribute('aria-label', label);
    play.title = label;
    schedule();
  }

  gallery.querySelector('[data-station-prev]').addEventListener('click', () => show(index - 1, true));
  gallery.querySelector('[data-station-next]').addEventListener('click', () => show(index + 1, true));
  play.addEventListener('click', () => setPlaying(!playing));
  pins.forEach((pin) => pin.addEventListener('click', () => {
    show(slides.findIndex((slide) => slide.dataset.stationSlide === pin.dataset.launchPin), true);
  }));

  viewport.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') {
      touchStart = { x: event.clientX, y: event.clientY };
      window.clearTimeout(timer);
    }
  });
  viewport.addEventListener('pointerup', (event) => {
    if (!touchStart) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(index + (dx < 0 ? 1 : -1), true);
    else schedule();
  });
  viewport.addEventListener('pointercancel', () => {
    touchStart = null;
    schedule();
  });
  ['mouseenter', 'mouseleave', 'focusin', 'focusout'].forEach((event) => {
    gallery.addEventListener(event, () => window.requestAnimationFrame(schedule));
  });
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', () => setPlaying(!motion.matches));
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, { threshold: 0.25 }).observe(viewport);

  show(0);
  setPlaying(playing);
}

function syncBikeComparisons() {
  document.querySelectorAll('[data-bike-comparison]').forEach((comparison) => syncBikeComparison(comparison));
}

function syncBikeComparison(comparison) {
  const buttons = Array.from(comparison.querySelectorAll('.bike-switch [data-bike-select]'));
  const panes = Array.from(comparison.querySelectorAll('[data-bike-pane]'));
  const addonButtons = Array.from(comparison.querySelectorAll('[data-rear-addon-select]'));
  const addonPanel = comparison.querySelector('.bike-addon-panel');
  const cards = Array.from(comparison.querySelectorAll('[data-model-card]'));
  const modes = buttons.map((button) => button.dataset.bikeSelect).filter(Boolean);

  if (!modes.length) {
    return;
  }

  const activeMode = modes.includes(comparison.dataset.bikeMode) ? comparison.dataset.bikeMode : modes[0];
  const activeIndex = modes.indexOf(activeMode);
  comparison.dataset.bikeMode = activeMode;

  buttons.forEach((button) => {
    const isActive = button.dataset.bikeSelect === activeMode;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-selected', String(isActive));
  });

  cards.forEach((card) => {
    const isActive = card.dataset.modelCard === activeMode;
    card.classList.toggle('is-active', isActive);
    card.setAttribute('aria-pressed', String(isActive));
  });

  panes.forEach((pane) => {
    const paneIndex = modes.indexOf(pane.dataset.bikePane || '');
    pane.classList.remove('is-active', 'is-before', 'is-after');

    if (paneIndex === activeIndex) {
      pane.classList.add('is-active');
      return;
    }

    pane.classList.add(paneIndex < activeIndex ? 'is-before' : 'is-after');
  });

  const activeAddon = comparison.dataset.rearAddon === 'deck' ? 'deck' : 'seat';
  const rearOptionsEnabled = activeMode !== 'glide';
  comparison.dataset.rearAddon = activeAddon;

  if (addonPanel) {
    addonPanel.classList.toggle('is-disabled', !rearOptionsEnabled);
  }

  addonButtons.forEach((button) => {
    const isActive = button.dataset.rearAddonSelect === activeAddon;
    button.classList.toggle('is-active', isActive);
    button.disabled = !rearOptionsEnabled;
    button.setAttribute('aria-pressed', String(isActive));
  });
}

function setTheme(nextTheme, persist) {
  const preference = ['light', 'system'].includes(nextTheme) ? nextTheme : 'dark';
  const theme = preference === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : preference;
  const previousTheme = document.documentElement.dataset.theme;

  if (persist && previousTheme && previousTheme !== theme) {
    playThemeTransition();
  }

  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.themePreference = preference;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme === 'dark' ? '#000000' : '#ffffff');
  }

  if (persist) {
    writeRaw(STORAGE_KEYS.theme, preference);
  }
}

function playThemeTransition() {
  const root = document.documentElement;
  root.classList.remove('theme-soft-shift');
  window.requestAnimationFrame(() => {
    root.classList.add('theme-soft-shift');
    window.setTimeout(() => root.classList.remove('theme-soft-shift'), 260);
  });
}

function setLanguage(nextLanguage, persist) {
  const previousLanguage = currentLanguage;
  const preference = ['en', 'fr', 'ar'].includes(nextLanguage) ? nextLanguage : 'system';
  currentLanguage = preference === 'system' ? getDeviceLanguage() : preference;

  if (persist && previousLanguage !== currentLanguage) {
    playLanguageTransition();
  }

  document.documentElement.lang = currentLanguage;
  document.documentElement.dir = currentLanguage === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.dataset.languagePreference = preference;

  document.querySelectorAll('[data-lang-button]').forEach((button) => {
    const active = button.dataset.langButton === preference;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const languageCode = document.querySelector('[data-language-current]');
  if (languageCode) languageCode.textContent = currentLanguage.toUpperCase();

  if (persist) {
    writeRaw(STORAGE_KEYS.language, preference);
  }

  refreshInterface();
}

function playLanguageTransition() {
  const root = document.querySelector('.page-root');
  if (!root) {
    return;
  }

  root.classList.remove('language-shift');
  void root.offsetWidth;
  root.classList.add('language-shift');
  window.setTimeout(() => root.classList.remove('language-shift'), 780);
}

function translatePage() {
  document.querySelectorAll('[data-i18n]').forEach((element) => {
    if (!element.dataset.defaultText) {
      element.dataset.defaultText = element.textContent.trim();
    }
    element.textContent = translate(element.dataset.i18n, element.dataset.defaultText);
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((element) => {
    if (!element.dataset.defaultPlaceholder) {
      element.dataset.defaultPlaceholder = element.getAttribute('placeholder') || '';
    }
    element.setAttribute('placeholder', translate(element.dataset.i18nPlaceholder, element.dataset.defaultPlaceholder));
  });

  document.querySelectorAll('[data-i18n-alt]').forEach((element) => {
    element.alt = translate(element.dataset.i18nAlt, element.alt);
  });

  document.querySelectorAll('[data-i18n-title]').forEach((element) => {
    if (!element.dataset.defaultTitle) {
      element.dataset.defaultTitle = element.getAttribute('title') || '';
    }
    const translated = translate(element.dataset.i18nTitle, element.dataset.defaultTitle);
    element.setAttribute('title', translated);
    element.setAttribute('aria-label', translated);
  });

  document.querySelectorAll('[data-i18n-aria-label]').forEach((element) => {
    if (!element.dataset.defaultAriaLabel) {
      element.dataset.defaultAriaLabel = element.getAttribute('aria-label') || '';
    }
    element.setAttribute(
      'aria-label',
      translate(element.dataset.i18nAriaLabel, element.dataset.defaultAriaLabel)
    );
  });

  document.querySelectorAll('[data-status-key]').forEach((element) => {
    element.textContent = translate(element.dataset.statusKey, element.textContent);
  });

  const footerYear = document.getElementById('footer-year');
  if (footerYear) {
    footerYear.textContent = String(new Date().getFullYear());
  }
}

function translate(key, fallback = key, variables = {}) {
  let text = TRANSLATIONS[currentLanguage]?.[key] ?? TRANSLATIONS.en?.[key] ?? fallback;

  Object.entries(variables).forEach(([token, value]) => {
    text = text.replaceAll(`{${token}}`, String(value));
  });

  return text;
}

function getSurveyResponses() {
  return window.SumeBackend?.getAllResponses() || readJson(STORAGE_KEYS.surveys, []);
}

function getTopLocationData(limit = 3) {
  return window.SumeBackend?.getTopLocations(limit) || getLocationClusterData(limit);
}

function getSurveyStats() {
  return (
    window.SumeBackend?.getStats() || {
      totalUsers: getSurveyResponses().length,
      mostCommonCategory: 'none',
      mostSelectedAreas: [],
    }
  );
}

function getLocationClusterData(limit) {
  if (window.SumeBackend?.getLocationClusters) {
    return window.SumeBackend.getLocationClusters(limit);
  }

  const clusters = clusterPointsByRadius(collectAdminHotspotPoints(getSurveyResponses()), ADMIN_HOTSPOT_RADIUS_KM).map((cluster) => ({
    ...cluster,
    place: summarizePointPlaces(cluster.points, 1) || 'Unknown',
  }));

  if (typeof limit === 'number' && limit > 0) {
    return clusters.slice(0, limit);
  }

  return clusters;
}

function getResponseLocations(response) {
  if (Array.isArray(response?.selectedLocations)) {
    return response.selectedLocations;
  }
  if (Array.isArray(response?.selectedPoints)) {
    return response.selectedPoints;
  }
  return [];
}

function isManagementPage() {
  return ['admin', 'owner'].includes(document.body.dataset.page || '');
}

function isManagementSessionActive() {
  const page = document.body.dataset.page || '';
  if (page === 'owner') {
    return window.SumeBackend?.isOwnerSessionActive() === true;
  }
  if (page === 'admin') {
    return window.SumeBackend?.isAdminSessionActive() === true;
  }
  return false;
}

function bindPageTransitions() {
  document.querySelectorAll('a[href]').forEach((link) => {
    const href = link.getAttribute('href');
    if (!href || /^(mailto:|tel:|https?:|#|javascript:)/i.test(href)) {
      return;
    }

    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank') {
        return;
      }

      event.preventDefault();
      document.body.classList.add('is-exiting');
      window.setTimeout(() => {
        window.location.href = href;
      }, 220);
    });
  });
}

function initRevealAnimations() {
  const revealItems = document.querySelectorAll('.reveal');
  if (!revealItems.length) {
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.15 }
  );

  revealItems.forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index * 70, 320)}ms`;
    observer.observe(item);
  });
}

function initCounters() {
  const counters = document.querySelectorAll('[data-counter]');
  if (!counters.length) {
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }
        animateCounter(entry.target, Number(entry.target.dataset.targetValue || '0'));
        entry.target.dataset.counted = 'true';
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.4 }
  );

  counters.forEach((counter) => observer.observe(counter));
}

function animateCounter(element, targetValue) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    element.textContent = String(targetValue);
    return;
  }

  const start = performance.now();
  const duration = 1100;

  function step(timestamp) {
    const progress = Math.min((timestamp - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = String(Math.round(targetValue * eased));
    if (progress < 1) {
      window.requestAnimationFrame(step);
    }
  }

  window.requestAnimationFrame(step);
}

function bindSurveyMap() {
  const mapElement = document.getElementById('survey-map');
  if (!mapElement) {
    return;
  }

  const clearButton = document.getElementById('survey-map-clear');
  const centerButton = document.getElementById('survey-map-center');
  const form = document.getElementById('survey-form');

  if (typeof window.L === 'undefined') {
    surveyMapState.isUnavailable = true;
    mapElement.classList.add('is-unavailable');
    mapElement.innerHTML = `<div class="survey-map-fallback" data-i18n="survey.mapUnavailable">${escapeHtml(
      translate('survey.mapUnavailable', 'The map could not load right now.')
    )}</div>`;
    if (clearButton) {
      clearButton.disabled = true;
    }
    if (centerButton) {
      centerButton.disabled = true;
    }
    updateSurveyMapSummary();
    return;
  }

  surveyMapState.isUnavailable = false;
  surveyMapState.map = window.L.map(mapElement, {
    zoomControl: true,
    attributionControl: false,
  }).setView(SURVEY_MAP_CENTER, 12);

  window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
  }).addTo(surveyMapState.map);

  surveyMapState.map.on('click', (event) => {
    addSurveyMapPoint(event.latlng);
  });

  if (clearButton) {
    clearButton.addEventListener('click', clearSurveyMapPoints);
  }
  centerButton?.addEventListener('click', () => addSurveyMapPoint(surveyMapState.map.getCenter()));

  if (form) {
    form.addEventListener('reset', () => {
      window.setTimeout(() => clearSurveyMapPoints(), 0);
    });
  }

  window.setTimeout(() => {
    surveyMapState.map?.invalidateSize();
  }, 60);

  window.addEventListener('resize', () => {
    surveyMapState.map?.invalidateSize();
  });

  updateSurveyMapSummary();
}

function addSurveyMapPoint(latlng) {
  if (!surveyMapState.map || typeof window.L === 'undefined') {
    return;
  }

  const point = {
    lat: Number(latlng.lat.toFixed(5)),
    lng: Number(latlng.lng.toFixed(5)),
    place: '',
    isResolving: true,
    discarded: false,
  };

  if (isSurveyPointWithinRestrictedRadius(point)) {
    setStatusMessage('survey-status', 'messages.mapPointTooClose');
    showToast(translate('messages.mapPointTooClose', 'Choose a point outside the 0.5 km radius.'));
    return;
  }

  const marker = window.L.circleMarker([point.lat, point.lng], {
    radius: 7.5,
    weight: 2.4,
    color: '#f7fbff',
    fillColor: '#25bdd6',
    fillOpacity: 0.94,
  });

  marker.addTo(surveyMapState.map);
  updateSurveyPointMarker(marker, point);

  surveyMapState.markers.push(marker);
  surveyMapState.selectedPoints.push(point);
  updateSurveyMapSummary();
  queueSurveyReverseGeocode(point, marker);
}

function clearSurveyMapPoints() {
  surveyMapState.selectedPoints.forEach((point) => {
    point.discarded = true;
  });
  surveyMapState.markers.forEach((marker) => marker.remove());
  surveyMapState.markers = [];
  surveyMapState.selectedPoints = [];
  updateSurveyMapSummary();
}

function getSurveyMapPoints() {
  return surveyMapState.selectedPoints.map((point) => ({
    lat: point.lat,
    lng: point.lng,
    place: normalizeStoredSurveyPlace(point.place),
  }));
}

function isSurveyPointWithinRestrictedRadius(candidatePoint) {
  return surveyMapState.selectedPoints.some(
    (selectedPoint) => haversineDistanceKm(selectedPoint, candidatePoint) <= ADMIN_HOTSPOT_RADIUS_KM
  );
}

function updateSurveyMapSummary() {
  const countElement = document.getElementById('survey-map-count');
  const listElement = document.getElementById('survey-map-points');

  if (countElement) {
    countElement.textContent = String(surveyMapState.selectedPoints.length);
  }

  if (!listElement) {
    return;
  }

  if (!surveyMapState.selectedPoints.length) {
    listElement.innerHTML = `<span class="map-chip map-chip--empty">${escapeHtml(
      translate('survey.mapEmpty', 'No map points selected yet.')
    )}</span>`;
    return;
  }

  listElement.innerHTML = surveyMapState.selectedPoints
    .map((point, index) => `
      <span class="map-chip${point.isResolving ? ' map-chip--pending' : ''}">
        ${escapeHtml(translate('survey.mapPointTemplate', 'Point {index}', { index: index + 1 }))}: ${escapeHtml(
          getReadableSurveyPlace(point)
        )} (${escapeHtml(formatMapCoordinate(point.lat))}, ${escapeHtml(formatMapCoordinate(point.lng))})
      </span>
    `)
    .join('');
}

function refreshSurveyPointMarkers() {
  surveyMapState.markers.forEach((marker, index) => {
    const point = surveyMapState.selectedPoints[index];
    if (marker && point) {
      updateSurveyPointMarker(marker, point);
    }
  });
}

function queueSurveyReverseGeocode(point, marker) {
  const scheduledLookup = surveyMapState.reverseQueue.then(() => reverseGeocodeSurveyPoint(point, marker));
  surveyMapState.reverseQueue = scheduledLookup.catch(() => undefined);
  return scheduledLookup;
}

async function reverseGeocodeSurveyPoint(point, marker) {
  if (point.discarded) {
    return;
  }

  const delayMs = Math.max(0, 1100 - (Date.now() - surveyMapState.lastReverseLookupAt));
  if (delayMs) {
    await wait(delayMs);
  }

  surveyMapState.lastReverseLookupAt = Date.now();

  try {
    point.place = await fetchSurveyPlaceName(point.lat, point.lng);
  } catch {
    point.place = 'Unknown';
  } finally {
    point.isResolving = false;
    if (point.discarded) {
      return;
    }
    updateSurveyPointMarker(marker, point);
    updateSurveyMapSummary();
  }
}

async function fetchSurveyPlaceName(lat, lng) {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    format: 'jsonv2',
    addressdetails: '1',
    zoom: '16',
    'accept-language': getNominatimLanguage(),
  });

  const response = await fetch(`${NOMINATIM_REVERSE_URL}?${params.toString()}`, {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Nominatim reverse lookup failed with status ${response.status}`);
  }

  const result = await response.json();
  return extractSurveyPlaceName(result);
}

function extractSurveyPlaceName(result) {
  const address = result?.address || {};
  const addressKeys = [
    'suburb',
    'neighbourhood',
    'quarter',
    'city_district',
    'district',
    'borough',
    'residential',
    'hamlet',
    'municipality',
    'town',
    'village',
    'city',
  ];

  for (const key of addressKeys) {
    const value = address[key];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }

  if (typeof result?.name === 'string' && result.name.trim()) {
    return result.name.trim();
  }

  if (typeof result?.display_name === 'string' && result.display_name.trim()) {
    return result.display_name.split(',')[0].trim();
  }

  return 'Unknown';
}

function getNominatimLanguage() {
  if (currentLanguage === 'fr') {
    return 'fr';
  }
  if (currentLanguage === 'ar') {
    return 'ar';
  }
  return 'en';
}

function updateSurveyPointMarker(marker, point) {
  marker.bindTooltip(
    `
      <strong>${escapeHtml(getReadableSurveyPlace(point))}</strong>
      <span>${escapeHtml(formatMapCoordinate(point.lat))}, ${escapeHtml(formatMapCoordinate(point.lng))}</span>
    `,
    {
      direction: 'top',
      offset: [0, -10],
    }
  );
}

function getReadableSurveyPlace(point) {
  if (point.isResolving) {
    return translate('survey.mapLocating', 'Looking up area...');
  }
  return localizeStoredSurveyPlace(point.place);
}

function localizeStoredSurveyPlace(place) {
  return normalizeStoredSurveyPlace(place) === 'Unknown'
    ? translate('survey.unknownPlace', 'Unknown')
    : normalizeStoredSurveyPlace(place);
}

function normalizeStoredSurveyPlace(place) {
  return typeof place === 'string' && place.trim() ? place.trim() : 'Unknown';
}

function renderLatestSurveySubmission() {
  const panel = document.getElementById('survey-submission-panel');
  const listElement = document.getElementById('survey-submitted-points');

  if (!panel || !listElement) {
    return;
  }

  const surveys = getSurveyResponses();
  const latestSurvey = surveys[surveys.length - 1];

  if (!latestSurvey) {
    panel.classList.add('is-hidden');
    listElement.innerHTML = '';
    return;
  }

  if (!Object.prototype.hasOwnProperty.call(latestSurvey, 'selectedPoints') && !Object.prototype.hasOwnProperty.call(latestSurvey, 'selectedLocations')) {
    panel.classList.add('is-hidden');
    listElement.innerHTML = '';
    return;
  }

  panel.classList.remove('is-hidden');

  const points = getResponseLocations(latestSurvey);
  if (!points.length) {
    listElement.innerHTML = `<span class="map-chip map-chip--empty">${escapeHtml(
      translate('survey.submittedEmpty', 'No map points were submitted with the latest response.')
    )}</span>`;
    return;
  }

  listElement.innerHTML = points
    .map((point, index) => `
      <span class="map-chip">
        ${escapeHtml(translate('survey.mapPointTemplate', 'Point {index}', { index: index + 1 }))}: ${escapeHtml(
          localizeStoredSurveyPlace(point.place)
        )} (${escapeHtml(formatMapCoordinate(point.lat))}, ${escapeHtml(formatMapCoordinate(point.lng))})
      </span>
    `)
    .join('');
}

function renderSurveyTopAreas() {
  const listElement = document.getElementById('survey-top-areas');
  if (!listElement) {
    return;
  }

  const topAreas = getTopLocationData(3);
  if (!topAreas.length) {
    listElement.innerHTML = `<span class="map-chip map-chip--empty">${escapeHtml(
      translate('survey.topAreasEmpty', 'Top areas will appear after the first named map selections are saved.')
    )}</span>`;
    return;
  }

  listElement.innerHTML = topAreas
    .map((entry) => `
      <span class="map-chip">
        ${escapeHtml(
          translate('survey.topAreaTemplate', '{place}: {count}', {
            place: localizeStoredSurveyPlace(entry.place),
            count: entry.count,
          })
        )}
      </span>
    `)
    .join('');
}

function countSurveyTopAreas(surveys) {
  const places = surveys
    .flatMap((survey) => getResponseLocations(survey))
    .filter((point) => Object.prototype.hasOwnProperty.call(point, 'place'))
    .map((point) => normalizeStoredSurveyPlace(point.place));

  const counts = new Map();
  places.forEach((place) => {
    const key = place.toLocaleLowerCase();
    const entry = counts.get(key) || { place, count: 0 };
    entry.count += 1;
    counts.set(key, entry);
  });

  return Array.from(counts.values()).sort((left, right) => {
    if (right.count !== left.count) {
      return right.count - left.count;
    }
    return left.place.localeCompare(right.place);
  });
}

function formatMapCoordinate(value) {
  return Number(value).toFixed(4);
}

function wait(durationMs) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, durationMs);
  });
}

function bindAdminHotspotMap() {
  const mapElement = document.getElementById('admin-hotspot-map');
  if (!mapElement || adminHotspotMapState.map) {
    return;
  }

  if (typeof window.L === 'undefined') {
    adminHotspotMapState.isUnavailable = true;
    mapElement.classList.add('is-unavailable');
    mapElement.innerHTML = `<div class="survey-map-fallback">${escapeHtml(
      translate('admin.mapUnavailable', 'The admin hotspot map could not load right now.')
    )}</div>`;
    updateAdminHotspotMeta([], []);
    return;
  }

  adminHotspotMapState.isUnavailable = false;
  adminHotspotMapState.map = window.L.map(mapElement, {
    zoomControl: true,
    attributionControl: false,
  }).setView(SURVEY_MAP_CENTER, 12);

  window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
  }).addTo(adminHotspotMapState.map);

  adminHotspotMapState.pointLayer = window.L.layerGroup().addTo(adminHotspotMapState.map);
  adminHotspotMapState.hotspotLayer = window.L.layerGroup().addTo(adminHotspotMapState.map);

  window.setTimeout(() => {
    adminHotspotMapState.map?.invalidateSize();
  }, 80);

  window.addEventListener('resize', () => {
    adminHotspotMapState.map?.invalidateSize();
  });
}

function renderAdminHotspotMap(surveys) {
  const mapElement = document.getElementById('admin-hotspot-map');
  if (!mapElement) {
    return;
  }

  const hotspots = getLocationClusterData();
  const points = hotspots.flatMap((hotspot) => hotspot.points || []);

  updateAdminHotspotMeta(points, hotspots);

  if (!adminHotspotMapState.map || !adminHotspotMapState.pointLayer || !adminHotspotMapState.hotspotLayer) {
    return;
  }

  adminHotspotMapState.pointLayer.clearLayers();
  adminHotspotMapState.hotspotLayer.clearLayers();

  if (!points.length) {
    adminHotspotMapState.hasFitBounds = false;
    adminHotspotMapState.map.setView(SURVEY_MAP_CENTER, 12);
    window.setTimeout(() => adminHotspotMapState.map?.invalidateSize(), 60);
    return;
  }

  points.forEach((point) => {
    window.L.circleMarker([point.lat, point.lng], {
      radius: 4,
      stroke: false,
      fillColor: '#8ccfff',
      fillOpacity: 0.26,
    }).addTo(adminHotspotMapState.pointLayer);
  });

  const maxCount = Math.max(...hotspots.map((hotspot) => hotspot.count), 1);
  hotspots.forEach((hotspot, index) => {
    const intensity = hotspot.count / maxCount;
    const hotspotLatLng = [hotspot.center.lat, hotspot.center.lng];
    const placeSummary = summarizePointPlaces(hotspot.points);
    const tooltipHtml = `
      <strong>${escapeHtml(translate('admin.hotspotName', 'Hotspot {index}', { index: index + 1 }))}</strong>
      <span>${escapeHtml(translate('admin.hotspotCount', '{count} picks', { count: hotspot.count }))} | ${escapeHtml(
      translate('admin.hotspotRadius', '0.5 km radius')
    )}</span>
      <small>${escapeHtml(translate('admin.placesLabel', 'Places'))}: ${escapeHtml(placeSummary)}</small>
    `;

    const hotspotCircle = window.L.circle(hotspotLatLng, {
      radius: ADMIN_HOTSPOT_RADIUS_KM * 1000,
      color: getAdminHotspotColor(intensity),
      weight: 2,
      fillColor: getAdminHotspotColor(Math.min(1, intensity + 0.15)),
      fillOpacity: 0.16 + intensity * 0.2,
    });

    const hotspotMarker = window.L.marker(hotspotLatLng, {
      icon: createAdminHotspotIcon(hotspot.count, hotspot.count === maxCount && hotspot.count > 1),
      keyboard: false,
    });

    hotspotCircle.bindTooltip(tooltipHtml, {
      direction: 'top',
      offset: [0, -8],
    });
    hotspotMarker.bindTooltip(tooltipHtml, {
      direction: 'top',
      offset: [0, -24],
    });

    hotspotCircle.addTo(adminHotspotMapState.hotspotLayer);
    hotspotMarker.addTo(adminHotspotMapState.hotspotLayer);
  });

  const bounds = window.L.latLngBounds(points.map((point) => [point.lat, point.lng]));
  if (bounds.isValid()) {
    adminHotspotMapState.map.fitBounds(bounds.pad(0.18), { padding: [34, 34] });
  }

  adminHotspotMapState.hasFitBounds = true;
  window.setTimeout(() => adminHotspotMapState.map?.invalidateSize(), 60);
}

function updateAdminHotspotMeta(points, hotspots) {
  const zoneCount = document.getElementById('admin-hotspot-zone-count');
  const voteCount = document.getElementById('admin-hotspot-vote-count');
  const peakCount = document.getElementById('admin-hotspot-peak');
  const status = document.getElementById('admin-hotspot-status');
  const list = document.getElementById('admin-hotspot-list');

  if (zoneCount) {
    zoneCount.textContent = String(hotspots.length);
  }

  if (voteCount) {
    voteCount.textContent = String(points.length);
  }

  const strongest = hotspots[0]?.count || 0;
  if (peakCount) {
    peakCount.textContent = strongest ? String(strongest) : translate('admin.mapPeakNone', 'No hotspot yet');
  }

  if (status) {
    if (!points.length) {
      status.textContent = translate('admin.mapEmpty', 'No mapped survey points yet.');
    } else {
      status.textContent = `${translate('admin.mapPeak', 'Strongest zone')}: ${translate('admin.hotspotCount', '{count} picks', {
        count: strongest,
      })} | ${translate('admin.placesLabel', 'Places')}: ${summarizePointPlaces(hotspots[0]?.points || [])}`;
    }
  }

  if (!list) {
    return;
  }

  if (!hotspots.length) {
    list.innerHTML = `<span class="map-chip map-chip--empty">${escapeHtml(
      translate('admin.mapEmpty', 'No mapped survey points yet.')
    )}</span>`;
    return;
  }

  list.innerHTML = hotspots
    .slice(0, 5)
    .map((hotspot, index) => `
      <span class="map-chip">
        ${escapeHtml(translate('admin.hotspotName', 'Hotspot {index}', { index: index + 1 }))}: ${escapeHtml(
          translate('admin.hotspotCount', '{count} picks', { count: hotspot.count })
        )} | ${escapeHtml(translate('admin.placesLabel', 'Places'))}: ${escapeHtml(summarizePointPlaces(hotspot.points))}
      </span>
    `)
    .join('');
}

function collectAdminHotspotPoints(surveys) {
  return surveys
    .flatMap((survey) => getResponseLocations(survey))
    .map((point) => ({
      lat: Number(point.lat),
      lng: Number(point.lng),
      place: normalizeStoredSurveyPlace(point.place),
    }))
    .filter((point) => Number.isFinite(point.lat) && Number.isFinite(point.lng));
}

function summarizePointPlaces(points, limit = 3) {
  const namedPlaces = (Array.isArray(points) ? points : [])
    .map((point) => normalizeStoredSurveyPlace(point?.place))
    .filter((place) => place !== 'Unknown');

  if (!namedPlaces.length) {
    return translate('admin.hotspotPlacesNone', 'No named place yet');
  }

  const counts = countValues(namedPlaces);
  return Object.entries(counts)
    .sort((left, right) => {
      if (right[1] !== left[1]) {
        return right[1] - left[1];
      }
      return left[0].localeCompare(right[0]);
    })
    .slice(0, limit)
    .map(([place, count]) => (count > 1 ? `${localizeStoredSurveyPlace(place)} (${count})` : localizeStoredSurveyPlace(place)))
    .join(', ');
}

function clusterPointsByRadius(points, radiusKm) {
  const initialClusters = [];

  points.forEach((point) => {
    let chosenCluster = null;
    let chosenDistance = Number.POSITIVE_INFINITY;

    initialClusters.forEach((cluster) => {
      const distance = haversineDistanceKm(point, cluster.center);
      if (distance <= radiusKm && distance < chosenDistance) {
        chosenCluster = cluster;
        chosenDistance = distance;
      }
    });

    if (!chosenCluster) {
      initialClusters.push({
        points: [point],
        center: { lat: point.lat, lng: point.lng },
      });
      return;
    }

    chosenCluster.points.push(point);
    chosenCluster.center = averagePoint(chosenCluster.points);
  });

  return mergeNearbyClusters(initialClusters, radiusKm)
    .map((cluster) => ({
      ...cluster,
      count: cluster.points.length,
    }))
    .sort((left, right) => right.count - left.count);
}

function mergeNearbyClusters(clusters, radiusKm) {
  const mergedClusters = clusters.map((cluster) => ({
    points: [...cluster.points],
    center: { ...cluster.center },
  }));

  let changed = true;
  while (changed) {
    changed = false;

    for (let index = 0; index < mergedClusters.length; index += 1) {
      for (let innerIndex = index + 1; innerIndex < mergedClusters.length; innerIndex += 1) {
        if (haversineDistanceKm(mergedClusters[index].center, mergedClusters[innerIndex].center) > radiusKm) {
          continue;
        }

        mergedClusters[index].points.push(...mergedClusters[innerIndex].points);
        mergedClusters[index].center = averagePoint(mergedClusters[index].points);
        mergedClusters.splice(innerIndex, 1);
        changed = true;
        break;
      }

      if (changed) {
        break;
      }
    }
  }

  return mergedClusters;
}

function averagePoint(points) {
  const totals = points.reduce(
    (accumulator, point) => {
      accumulator.lat += point.lat;
      accumulator.lng += point.lng;
      return accumulator;
    },
    { lat: 0, lng: 0 }
  );

  return {
    lat: totals.lat / points.length,
    lng: totals.lng / points.length,
  };
}

function haversineDistanceKm(left, right) {
  const earthRadiusKm = 6371;
  const latDelta = degreesToRadians(right.lat - left.lat);
  const lngDelta = degreesToRadians(right.lng - left.lng);
  const leftLat = degreesToRadians(left.lat);
  const rightLat = degreesToRadians(right.lat);

  const haversine =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(leftLat) * Math.cos(rightLat) * Math.sin(lngDelta / 2) ** 2;

  return 2 * earthRadiusKm * Math.asin(Math.sqrt(haversine));
}

function degreesToRadians(value) {
  return (value * Math.PI) / 180;
}

function getAdminHotspotColor(intensity) {
  if (intensity >= 0.84) {
    return '#58d3ba';
  }
  if (intensity >= 0.56) {
    return '#2aa7c8';
  }
  return '#1d6f9d';
}

function createAdminHotspotIcon(count, isStrongest) {
  const strongClass = isStrongest ? ' admin-hotspot-pin--strong' : '';

  return window.L.divIcon({
    className: 'admin-hotspot-icon',
    html: `<span class="admin-hotspot-pin${strongClass}">${escapeHtml(String(count))}</span>`,
    iconSize: isStrongest ? [50, 50] : [42, 42],
    iconAnchor: isStrongest ? [25, 25] : [21, 21],
    tooltipAnchor: [0, -20],
  });
}

function bindSurveyForm() {
  const form = document.getElementById('survey-form');
  if (!form) {
    return;
  }

  const steps = Array.from(form.querySelectorAll('[data-survey-step]'));
  const progress = form.querySelector('[data-survey-progress]');
  const meter = progress.querySelector('progress');
  const count = progress.querySelector('[data-survey-count]');
  const optional = progress.querySelector('[data-survey-optional]');
  const back = form.querySelector('[data-survey-back]');
  const next = form.querySelector('[data-survey-next]');
  const mapStep = form.querySelector('[data-survey-map-step]');
  const status = document.getElementById('survey-status');
  const confirmation = document.querySelector('[data-survey-confirmation]');
  const lastStep = steps.length - 1;
  let activeStep = 0;
  let mapInitialized = false;
  let saving = false;

  form.noValidate = true;
  progress.hidden = false;
  meter.max = steps.length;
  showStep(0, false);

  if (window.SumeBackend?.isSurveyIntakeOpen?.() !== true) {
    steps[0].inert = true;
    next.disabled = true;
    form.addEventListener('submit', (event) => event.preventDefault());
    setStatusMessage('survey-status', 'survey.flow.closed');
    return;
  }

  back.addEventListener('click', () => showStep(activeStep - 1));
  mapStep.addEventListener('click', () => {
    if (surveyMapState.selectedPoints.length && status.dataset.statusKey === 'survey.validationMap') {
      clearStatus();
    }
  });

  function clearStatus() {
    delete status.dataset.statusKey;
    status.textContent = '';
  }

  function showStep(index, moveFocus = true) {
    activeStep = index;
    const step = steps[index];
    steps.forEach((item) => { item.hidden = item !== step; });
    count.textContent = `${index + 1} / ${steps.length}`;
    meter.value = index + 1;
    optional.hidden = !step.hasAttribute('data-optional');
    back.hidden = index === 0;
    next.dataset.i18n = index === lastStep ? 'survey.submit' : 'survey.flow.next';
    next.textContent = translate(next.dataset.i18n);
    clearStatus();

    if (step === mapStep) {
      if (!mapInitialized) {
        bindSurveyMap();
        mapInitialized = true;
      }
      surveyMapState.map?.invalidateSize({ pan: false });
    }
    if (moveFocus) {
      step.querySelector('[data-survey-title]').focus({ preventScroll: true });
      const progressTop = progress.getBoundingClientRect().top;
      if (progressTop < 112 || progressTop > window.innerHeight - 180) {
        form.scrollIntoView({ block: 'start' });
      }
    }
  }

  function validateStep(step) {
    const invalid = Array.from(step.querySelectorAll('input, select, textarea'))
      .find((field) => !field.validity.valid);
    if (invalid) {
      invalid.reportValidity();
      return false;
    }
    if (step === mapStep && !surveyMapState.selectedPoints.length) {
      setStatusMessage('survey-status', 'survey.validationMap');
      return false;
    }
    return true;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (saving || form.hidden || !validateStep(steps[activeStep])) {
      return;
    }
    if (activeStep < lastStep) {
      showStep(activeStep + 1);
      return;
    }

    const formData = new FormData(form);
    const selectedEquipment = Array.from(form.querySelectorAll('input[name="equipment"]:checked'), (input) => input.value);
    const otherEquipment = String(formData.get('equipmentOther') || '').trim();

    if (otherEquipment) {
      selectedEquipment.push(`other:${otherEquipment}`);
    }

    const submission = {
      name: String(formData.get('name') || '').trim() || 'Anonymous',
      email: String(formData.get('email') || '').trim(),
      category: String(formData.get('category') || ''),
      ageRange: String(formData.get('ageRange') || ''),
      bikeUsage: String(formData.get('bikeUsage') || ''),
      ridePrice: String(formData.get('ridePrice') || ''),
      bikePreference: String(formData.get('bikePreference') || ''),
      equipment: selectedEquipment,
      purpose: String(formData.get('purpose') || ''),
      replaceTransport: String(formData.get('replaceTransport') || ''),
      suggestion: String(formData.get('suggestion') || '').trim(),
      betaTester: formData.get('betaTester') === 'on',
      receiveUpdates: formData.get('receiveUpdates') === 'on',
    };

    saving = true;
    form.dataset.saving = '';
    back.disabled = true;
    next.disabled = true;
    steps[activeStep].inert = true;
    setStatusMessage('survey-status', 'survey.flow.saving');

    try {
      if (surveyMapState.selectedPoints.some((point) => point.isResolving)) {
        await surveyMapState.reverseQueue;
      }
      const result = window.SumeBackend?.submitSurvey({
        ...submission,
        selectedLocations: getSurveyMapPoints(),
      });
      if (!result?.ok) {
        if (result?.code === 'missing_map_points') {
          showStep(steps.indexOf(mapStep));
          setStatusMessage('survey-status', 'survey.validationMap');
        } else {
          setStatusMessage('survey-status', 'survey.flow.saveError');
        }
        return;
      }

      refreshInterface();
      form.hidden = true;
      confirmation.hidden = false;
      confirmation.querySelector('h2').focus({ preventScroll: true });
      confirmation.scrollIntoView({ block: 'start' });
    } finally {
      saving = false;
      delete form.dataset.saving;
      back.disabled = false;
      next.disabled = false;
      steps[lastStep].inert = false;
    }
  });
}

function bindCommunityForm() {
  const form = document.getElementById('community-form');
  if (!form) {
    return;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const suggestions = readJson(STORAGE_KEYS.suggestions, []);
    suggestions.push({
      id: `suggestion-${Date.now()}`,
      createdAt: new Date().toISOString(),
      name: String(formData.get('name') || '').trim() || 'Anonymous',
      topic: String(formData.get('topic') || '').trim(),
      message: String(formData.get('message') || '').trim(),
    });

    writeJson(STORAGE_KEYS.suggestions, suggestions);
    form.reset();
    showToast(translate('messages.communitySaved', 'Your idea was added to the SUME board.'));
    refreshInterface();
  });
}

function bindSupportForm() {
  const form = document.getElementById('support-form');
  if (!form) {
    return;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const supporters = readJson(STORAGE_KEYS.supporters, []);
    supporters.push({
      id: `support-${Date.now()}`,
      createdAt: new Date().toISOString(),
      name: String(formData.get('name') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      supportType: String(formData.get('supportType') || ''),
      message: String(formData.get('message') || '').trim(),
    });

    writeJson(STORAGE_KEYS.supporters, supporters);
    form.reset();
    showToast(translate('messages.supportSaved', 'Support inquiry received.'));
    refreshInterface();
  });
}

function bindContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) {
    return;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const contacts = readJson(STORAGE_KEYS.contacts, []);
    contacts.push({
      id: `contact-${Date.now()}`,
      createdAt: new Date().toISOString(),
      name: String(formData.get('name') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      company: String(formData.get('company') || '').trim(),
      message: String(formData.get('message') || '').trim(),
    });

    writeJson(STORAGE_KEYS.contacts, contacts);
    form.reset();
    showToast(translate('messages.contactSaved', 'Message received.'));
    refreshInterface();
  });
}

function bindAdminControls() {
  const form = document.getElementById('admin-login-form');
  const logoutButton = document.getElementById('admin-logout');

  if (!form || !isManagementPage()) {
    return;
  }

  const isOwnerPage = document.body.dataset.page === 'owner';

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const email = String(formData.get('email') || '').trim().toLowerCase();
    const password = String(formData.get('password') || '').trim();
    const isValid = !isOwnerPage && window.SumeBackend?.authenticateAdmin(email, password) === true;
    if (!isOwnerPage) window.SumeBackend?.setAdminSession(isValid);

    showToast(
      translate(
        isValid
          ? isOwnerPage
            ? 'messages.ownerLoginSuccess'
            : 'messages.adminLoginSuccess'
          : isOwnerPage
            ? 'messages.ownerLoginError'
            : 'messages.adminLoginError',
        isValid
          ? isOwnerPage
            ? 'Owner access granted.'
            : 'Admin access granted.'
          : isOwnerPage
            ? 'Incorrect owner credentials.'
            : 'Incorrect admin credentials.'
      )
    );
    refreshInterface();
  });

  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      if (isOwnerPage) {
        window.SumeBackend?.clearSession('owner');
      } else {
        window.SumeBackend?.clearSession('admin');
      }
      showToast(
        translate(
          isOwnerPage ? 'messages.ownerLogout' : 'messages.adminLogout',
          isOwnerPage ? 'Owner session closed.' : 'Admin session closed.'
        )
      );
      refreshInterface();
    });
  }
}

function bindOwnerAccessManager() {
  const form = document.getElementById('owner-access-form');
  if (!form) {
    return;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (window.SumeBackend?.isOwnerSessionActive() !== true) {
      setStatusMessage('owner-access-status', 'owner.idleStatus');
      showToast(translate('owner.idleStatus', 'Owner access is ready when you sign in.'));
      return;
    }

    const formData = new FormData(form);
    const result = window.SumeBackend?.addAdminCredential({
      email: String(formData.get('email') || '').trim(),
      password: String(formData.get('password') || '').trim(),
    });

    if (!result?.ok) {
      const statusKey =
        result?.code === 'duplicate_email'
          ? 'messages.adminCredentialExists'
          : result?.code === 'reserved_email'
            ? 'messages.adminCredentialReserved'
            : 'messages.adminCredentialInvalid';
      const fallback =
        result?.code === 'duplicate_email'
          ? 'This admin email already exists.'
          : result?.code === 'reserved_email'
            ? 'The owner email stays reserved for the owner console.'
            : 'Enter both an email and a password for the new admin account.';
      setStatusMessage('owner-access-status', statusKey);
      showToast(translate(statusKey, fallback));
      return;
    }

    form.reset();
    setStatusMessage('owner-access-status', 'messages.adminCredentialSaved');
    showToast(translate('messages.adminCredentialSaved', 'Admin credentials saved.'));
    refreshInterface();
  });
}

function refreshInterface() {
  translatePage();
  syncBikeComparisons();
  updateAdminLinkState();
  updateCounterTargets();
  updateSurveyMeta();
  updateSurveyMapSummary();
  refreshSurveyPointMarkers();
  renderLatestSurveySubmission();
  renderSurveyTopAreas();
  updateCommunityMeta();
  renderSuggestionBoard();
  renderAdminDashboard();
  renderOwnerAccessManager();
}

function updateAdminLinkState() {
  const ownerActive = window.SumeBackend?.isOwnerSessionActive() === true;
  const isLoggedIn = window.SumeBackend?.isAdminSessionActive() === true || ownerActive;
  document.querySelectorAll('.admin-link').forEach((link) => {
    link.classList.toggle('is-logged', isLoggedIn);
    link.setAttribute('href', ownerActive ? 'me.html' : 'admin.html');
  });
}

function updateCounterTargets() {
  const surveys = getSurveyResponses();
  const supporters = readJson(STORAGE_KEYS.supporters, []);
  const betaTesters = surveys.filter((survey) => survey.betaTester).length;

  document.querySelectorAll('[data-counter]').forEach((counter) => {
    const baseValue = Number(counter.dataset.base || '0');
    let targetValue = baseValue;

    if (counter.dataset.counter === 'surveys') {
      targetValue += surveys.length;
    } else if (counter.dataset.counter === 'supporters') {
      targetValue += supporters.length;
    } else if (counter.dataset.counter === 'bikes') {
      targetValue += betaTesters * 2 + supporters.length * 3;
    }

    counter.dataset.targetValue = String(targetValue);
    if (counter.dataset.counted === 'true') {
      counter.textContent = String(targetValue);
    }
  });
}

function updateSurveyMeta() {
  const total = document.getElementById('survey-total');
  if (total) {
    total.textContent = String(getSurveyStats().totalUsers);
  }
}

function updateCommunityMeta() {
  const countNote = document.getElementById('community-count-note');
  if (!countNote) {
    return;
  }

  countNote.textContent = translate('community.boardCountTemplate', '{count} ideas on the board', {
    count: readJson(STORAGE_KEYS.suggestions, []).length,
  });
}

function renderSuggestionBoard() {
  const container = document.getElementById('suggestions-list');
  if (!container) {
    return;
  }

  const suggestions = readJson(STORAGE_KEYS.suggestions, []).slice().reverse();
  if (!suggestions.length) {
    container.innerHTML = `<div class="status-box">${escapeHtml(translate('admin.empty', 'No entries yet.'))}</div>`;
    return;
  }

  container.innerHTML = suggestions.map((item) => `
    <article class="suggestion-card">
      <div class="suggestion-meta">
        <strong>${escapeHtml(item.topic)}</strong>
        <span>${escapeHtml(formatDate(item.createdAt))}</span>
      </div>
      <p>${escapeHtml(item.message)}</p>
      <div class="response-meta">
        <strong>${escapeHtml(item.name)}</strong>
      </div>
    </article>
  `).join('');
}

function renderAdminDashboard() {
  const loginCard = document.getElementById('admin-login-card');
  const dashboard = document.getElementById('admin-dashboard');
  const insightSection = document.getElementById('admin-data-panels');
  const listsSection = document.getElementById('admin-data-lists');

  if (!loginCard || !dashboard || !insightSection || !listsSection) {
    return;
  }

  const isLoggedIn = isManagementSessionActive();
  loginCard.classList.toggle('is-hidden', isLoggedIn);
  dashboard.classList.toggle('is-hidden', !isLoggedIn);
  insightSection.classList.toggle('is-hidden', !isLoggedIn);
  listsSection.classList.toggle('is-hidden', !isLoggedIn);

  if (!isLoggedIn) {
    return;
  }

  const surveys = getSurveyResponses().slice().reverse();
  const supporters = readJson(STORAGE_KEYS.supporters, []).slice().reverse();
  const ideas = readJson(STORAGE_KEYS.suggestions, []).slice().reverse();
  const stats = getSurveyStats();

  setText('admin-survey-count', String(stats.totalUsers));
  setText('admin-support-count', String(supporters.length));
  setText('admin-suggestion-count', String(ideas.length));
  renderAdminInsights(document.getElementById('admin-insights'), surveys);
  renderAdminHotspotMap(surveys);

  renderDashboardList('admin-surveys', surveys, (item) => {
    const details = [
      localizeOption('category', item.category),
      localizeOption('ageRange', item.ageRange),
      localizeOption('bikeUsage', item.bikeUsage),
      localizeOption('ridePrice', item.ridePrice),
      localizeOption('bikePreference', item.bikePreference),
      equipmentSummary(item.equipment || []),
      localizeOption('purpose', item.purpose),
      localizeOption('replaceTransport', item.replaceTransport),
    ].filter(Boolean);

    const locations = getResponseLocations(item);
    if (locations.length) {
      details.push(`${translate('admin.placesLabel', 'Places')}: ${summarizePointPlaces(locations, 4)}`);
    }

    if (item.suggestion) {
      details.push(item.suggestion);
    }

    return `
      <article class="response-card">
        <div class="response-meta">
          <strong>${escapeHtml(item.name || 'Anonymous')}</strong>
          <span>${escapeHtml(formatDate(item.createdAt))}</span>
        </div>
        <p>${escapeHtml(item.email || '')}</p>
        <ul>${details.map((detail) => `<li>${escapeHtml(detail)}</li>`).join('')}</ul>
      </article>
    `;
  });

  renderDashboardList('admin-supporters', supporters, (item) => `
    <article class="response-card">
      <div class="response-meta">
        <strong>${escapeHtml(item.name)}</strong>
        <span>${escapeHtml(formatDate(item.createdAt))}</span>
      </div>
      <p>${escapeHtml(item.email)}</p>
      <ul>
        <li>${escapeHtml(localizeOption('supportType', item.supportType))}</li>
        <li>${escapeHtml(item.message || '')}</li>
      </ul>
    </article>
  `);

  renderDashboardList('admin-suggestions', ideas, (item) => `
    <article class="response-card">
      <div class="response-meta">
        <strong>${escapeHtml(item.topic)}</strong>
        <span>${escapeHtml(formatDate(item.createdAt))}</span>
      </div>
      <p>${escapeHtml(item.message)}</p>
      <ul><li>${escapeHtml(item.name)}</li></ul>
    </article>
  `);
}

function renderOwnerAccessManager() {
  const panel = document.getElementById('owner-access-panel');
  const list = document.getElementById('owner-access-list');
  const status = document.getElementById('owner-access-status');

  if (!panel || !list) {
    return;
  }

  const isLoggedIn = window.SumeBackend?.isOwnerSessionActive() === true;
  panel.classList.toggle('is-hidden', !isLoggedIn);

  if (!isLoggedIn) {
    list.innerHTML = '';
    return;
  }

  if (status && !status.dataset.statusKey) {
    status.textContent = translate('owner.idleStatus', 'Owner access is ready.');
  }

  const credentials = window.SumeBackend?.getAdminCredentials() || [];
  if (!credentials.length) {
    list.innerHTML = `<div class="status-box">${escapeHtml(translate('owner.empty', 'No admin credentials saved yet.'))}</div>`;
    return;
  }

  list.innerHTML = credentials
    .map(
      (credential) => `
        <article class="response-card">
          <div class="response-meta">
            <strong>${escapeHtml(credential.email)}</strong>
            <span>${escapeHtml(formatDate(credential.createdAt))}</span>
          </div>
          <ul>
            <li>${escapeHtml(translate('owner.passwordLabel', 'Password'))}: ${escapeHtml(credential.password)}</li>
          </ul>
        </article>
      `
    )
    .join('');
}

function renderAdminInsights(container, surveys) {
  if (!container) {
    return;
  }

  const equipmentCounts = countValues(
    surveys.flatMap((survey) => (survey.equipment || []).map((value) => (value.startsWith('other:') ? 'other' : value)))
  );
  const preferenceCounts = countValues(surveys.map((survey) => survey.bikePreference || 'none'));

  if (!Object.keys(equipmentCounts).length && !Object.keys(preferenceCounts).length) {
    container.innerHTML = `<div class="status-box">${escapeHtml(translate('admin.insightFallback', 'Not enough survey data yet'))}</div>`;
    return;
  }

  const mostWanted = rankCount(equipmentCounts, 'top');
  const leastWanted = rankCount(equipmentCounts, 'bottom');
  const topPreference = rankCount(preferenceCounts, 'top');

  container.innerHTML = `
    <article class="feature-card insight-card">
      <span>${escapeHtml(translate('admin.insightMost', 'Most wanted'))}</span>
      <strong>${escapeHtml(localizeEquipmentInsight(mostWanted.key))}</strong>
      <p>${escapeHtml(String(mostWanted.count))}</p>
    </article>
    <article class="feature-card insight-card">
      <span>${escapeHtml(translate('admin.insightLeast', 'Less requested'))}</span>
      <strong>${escapeHtml(localizeEquipmentInsight(leastWanted.key))}</strong>
      <p>${escapeHtml(String(leastWanted.count))}</p>
    </article>
    <article class="feature-card insight-card">
      <span>${escapeHtml(translate('admin.insightPreference', 'Bike preference'))}</span>
      <strong>${escapeHtml(localizeOption('bikePreference', topPreference.key))}</strong>
      <p>${escapeHtml(String(topPreference.count))}</p>
    </article>
  `;
}

function renderDashboardList(elementId, items, renderItem) {
  const container = document.getElementById(elementId);
  if (!container) {
    return;
  }

  if (!items.length) {
    container.innerHTML = `<div class="status-box">${escapeHtml(translate('admin.empty', 'No entries yet.'))}</div>`;
    return;
  }

  container.innerHTML = items.map(renderItem).join('');
}

function countValues(values) {
  return values.reduce((accumulator, value) => {
    const key = value || 'none';
    accumulator[key] = (accumulator[key] || 0) + 1;
    return accumulator;
  }, {});
}

function rankCount(counts, direction) {
  const entries = Object.entries(counts);
  if (!entries.length) {
    return { key: 'none', count: 0 };
  }

  entries.sort((left, right) => left[1] - right[1]);
  const [key, count] = direction === 'top' ? entries[entries.length - 1] : entries[0];
  return { key, count };
}

function localizeOption(group, value) {
  if (!value || value === 'none') {
    return translate('common.none', 'No signal yet');
  }

  const option = OPTION_LABELS[group]?.[value];
  return option ? option[currentLanguage] || option.en : value;
}

function localizeEquipmentInsight(value) {
  if (!value || value === 'none') {
    return translate('common.none', 'No signal yet');
  }
  if (value === 'other') {
    return translate('common.other', 'Other');
  }
  return localizeOption('equipment', value);
}

function equipmentSummary(items) {
  if (!items.length) {
    return translate('common.none', 'No signal yet');
  }

  return items.map((item) => {
    if (item.startsWith('other:')) {
      return `${translate('common.other', 'Other')}: ${item.slice(6)}`;
    }
    return localizeOption('equipment', item);
  }).join(', ');
}

function setStatusMessage(elementId, key) {
  const element = document.getElementById(elementId);
  if (!element) {
    return;
  }

  element.dataset.statusKey = key;
  element.textContent = translate(key, element.textContent);
}

function showToast(message) {
  const toast = document.getElementById('site-toast');
  if (!toast) {
    return;
  }

  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => toast.classList.remove('show'), 2600);
}

function formatDate(value) {
  try {
    const locale = currentLanguage === 'ar' ? 'ar-DZ' : currentLanguage === 'fr' ? 'fr-FR' : 'en-US';
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  } catch {
    return value;
  }
}

function setText(elementId, value) {
  const element = document.getElementById(elementId);
  if (element) {
    element.textContent = value;
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function readJson(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function readRaw(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}
