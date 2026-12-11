import '../styles/globals.css';
import { CustomerProvider } from "@/lib/customerAuth";
import Layout from "../../Layout/Layout";
import { AppProps } from 'next/app';
import { Provider } from 'react-redux';
import store from '../../redux/store';
import { Toaster } from 'react-hot-toast';
import { useEffect } from 'react';
import { persistShopping } from '../../redux/shoppingStorage';

export default function App({ Component, pageProps }: AppProps) {
  useEffect(() => persistShopping(store), []);

  return (
    <Provider store={store}>
      <CustomerProvider>
        <Layout>
      <Toaster position="top-right" reverseOrder={false} />
        <Component {...pageProps} />
        </Layout>
      </CustomerProvider>
    </Provider>
  );
}
