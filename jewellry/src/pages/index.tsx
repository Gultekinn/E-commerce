import Categories from "@/components/Categories";
import PopularProduct from "@/components/PopularProduct";
import TrendSection from "@/components/TrendSection";
import Bussines from "@/components/Bussines";
import styles from "./Home.module.css";

export default function Home() {
  return (
    <>
      <section className={styles.background} aria-labelledby="collection-title">
        <div className={styles.content}>
          <h1 id="collection-title" className={styles.title}>New Collection</h1>
          <p className={styles.details}>
            Sculptural earrings, sparkling rings, and delicate pieces made for layering.
          </p>
          <a className={styles.shopnowbtn} href="#collections">
            Shop Collection <span aria-hidden="true">↓</span>
          </a>
        </div>
      </section>
      <Categories />
      <PopularProduct />
      <TrendSection />
      <Bussines />
    </>
  );
}
