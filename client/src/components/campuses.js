// Real photos of the three Islamabad campuses (Wikimedia Commons, free licences; resized for the
// web). Display data only — which university a student belongs to always comes from the server.
// Credits are shown on the landing page footer (CC BY-SA requires attribution).
export const CAMPUSES = {
  NUST: {
    name: 'NUST',
    full: 'National University of Sciences and Technology',
    place: 'H-12, Islamabad',
    image: '/landing/nust-campus.jpg',
    alt: 'NUST H-12 campus, Islamabad, seen from the hills',
    second: '/landing/nust-lake.jpg',
    secondAlt: 'Lake on the NUST campus at sunset',
  },
  FAST: {
    name: 'FAST',
    full: 'FAST National University of Computer and Emerging Sciences',
    place: 'H-11/4, Islamabad',
    image: '/landing/fast-campus.jpg',
    alt: 'Gardens and fountain at FAST, Islamabad campus',
    second: '/landing/fast-front.jpg',
    secondAlt: 'The big tree on the FAST Islamabad lawns',
  },
  COMSATS: {
    name: 'COMSATS',
    full: 'COMSATS University Islamabad',
    place: 'Park Road, Islamabad',
    image: '/landing/comsats-hdr.jpg',
    alt: 'COMSATS University Islamabad lawn at sunset',
    second: '/landing/comsats-back.jpg',
    secondAlt: 'COMSATS Islamabad blocks with the Margalla Hills behind',
  },
};

export const CAMPUS_ORDER = ['COMSATS', 'FAST', 'NUST'];

export const PHOTO_CREDITS = [
  ['NUST campus', 'M.Imran majeed', 'CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Nust.jpg'],
  ['NUST lake', 'Musab Saeed Siddiqui', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:NUST_Lake,_Islamabad.jpg'],
  ['FAST campus', 'Affan.nu', 'Public domain', 'https://commons.wikimedia.org/wiki/File:FAST,_Islamabad.jpg'],
  ['FAST lawn', 'Affan.nu', 'Public domain', 'https://commons.wikimedia.org/wiki/File:FAST-NU,_Islamabad.jpg'],
  ['COMSATS lawn', 'Nasir1194', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:20180411_173833_HDR.jpg'],
  ['COMSATS blocks', 'Yasir abbass', 'CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Comsats_back_view.jpg'],
  ['Students around a laptop', 'Vitaly Gariev', 'Unsplash License', 'https://unsplash.com/photos/-X4Qx4_4iMU'],
  ['Students working together', 'Vitaly Gariev', 'Unsplash License', 'https://unsplash.com/photos/kp7qkHTgSKc'],
  ['Flat viewing', 'Vitaly Gariev', 'Unsplash License', 'https://unsplash.com/photos/rNekFxd0ECA'],
  ['Car ride', 'Christian Lue', 'Unsplash License', 'https://unsplash.com/photos/Y5F1JAbo6IU'],
];
