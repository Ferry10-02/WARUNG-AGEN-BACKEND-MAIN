import Head from 'next/head';
import WarungSidebar from './WarungSidebar';
import WarungTopbar from './WarungTopbar';

export default function WarungLayout({ children, title = 'Warung Dashboard' }) {
  return (
    <>
      <Head>
        <title>{title}</title>
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f5f7fa; }
          .warung-wrap { display: flex; min-height: 100vh; background: #f5f7fa; }
          .warung-main { flex: 1; margin-left: 200px; overflow-y: auto; }
          .warung-content { padding: 20px; }
        `}</style>
      </Head>
      <div className="warung-wrap">
        <WarungSidebar />
        <div className="warung-main">
          <WarungTopbar />
          <div className="warung-content">
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
