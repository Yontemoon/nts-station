// NTS uses Firebase Auth. This web API key is public (it ships in nts.live).
export const FIREBASE_API_KEY = 'AIzaSyA4Qp5AvHC8Rev72-10-_DY614w_bxUCJU'

export const SIGN_IN_URL = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`
export const REFRESH_URL = `https://securetoken.googleapis.com/v1/token?key=${FIREBASE_API_KEY}`

// Private endpoint used by the NTS apps. Unofficial: may change without notice.
export const FAVOURITES_URL =
  'https://europe-west2-nts-ios-app.cloudfunctions.net/getShowFavouritesEurope'
