import type { GetServerSideProps } from "next";

export const getServerSideProps: GetServerSideProps = async () => ({
  redirect: { destination: "/cart", permanent: false },
});

export default function Checkout() {
  return null;
}
