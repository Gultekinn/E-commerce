import Head from "next/head";
import Categories from "@/components/Categories";
import styles from "./About.module.css";

export default function About() {
  return (
    <>
      <Head>
        <title>About BLINGG | Jewelry Store</title>
        <meta name="description" content="Explore the BLINGG jewelry collection, from sculptural earrings and sparkling rings to delicate pieces for layering." />
      </Head>

      <section aria-labelledby="about-title" className={styles.hero}>
        <div className={styles.heroInner}>
          <h1 id="about-title" className={styles.title}>About BLINGG</h1>
          <p className={styles.intro}>Sculptural earrings, sparkling rings, and delicate pieces made for layering.</p>
          <a href="#collections" className={styles.collectionLink}>
            Explore the Collection <span aria-hidden="true">↓</span>
          </a>
        </div>
      </section>

      <section aria-labelledby="about-collection-title" className={styles.story}>
        <div className={styles.storyInner}>
          <img
            src="https://www.apm.mc/cdn/shop/files/APM-Monaco-Collection-Up-and-Down.jpg?v=1732700021&width=1000"
            alt="Close-up of layered jewelry styled together"
            className={styles.storyImage}
            loading="lazy"
            decoding="async"
          />
          <div className={styles.storyCopy}>
            <h2 id="about-collection-title" className={styles.storyTitle}>A collection for the way you wear jewelry</h2>
            <p>Some pieces are easy to wear every day. Others draw the eye on their own. The collection brings those two styles together, from slim chains and subtle sparkle to striking cuffs and sculptural hoops.</p>
            <p>Start with a ring or a pair of earrings you love. Layer finer pieces around it, mix finishes, or let that one piece stand on its own.</p>
          </div>
        </div>
      </section>

      <Categories />
    </>
  );
}
