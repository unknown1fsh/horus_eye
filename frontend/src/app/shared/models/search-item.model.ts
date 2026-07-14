export interface SearchItem {
  type: 'country' | 'city';
  id: string;
  name: string;
  nameTr: string;
  meta: string;
  lat: number;
  lng: number;
  original: any;
}
