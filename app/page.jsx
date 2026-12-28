import { Preloader, Header, Slats, Cart } from '../components/Shell';
import { Hero, Engineering } from '../components/Films';
import Bikes from '../components/Bikes';
import Riders from '../components/Riders';
import { Offers, Types, Trade, Footer } from '../components/Sections';
import Blogs from '../components/Blogs';
export default function Page() {
  return <><Preloader /><Header /><main><Hero /><Bikes /><Riders /><Offers /><Types /><Engineering /><Blogs /><Trade /><Footer /></main><Cart /><Slats /></>;
}
