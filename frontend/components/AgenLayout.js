import Head from 'next/head';
import AgenSidebar from './AgenSidebar';
import AgenTopbar from './AgenTopbar';

export default function AgenLayout({ children, title = 'Agen Dashboard' }) {
  return (
    <>
      <Head>
        <title>{title}</title>
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f5f7fa; }
          .agen-wrap { display: flex; min-height: 100vh; background: #f5f7fa; }
          .agen-main { flex: 1; margin-left: 200px; overflow-y: auto; }
          .agen-content { padding: 20px; }
        `}</style>
      </Head>
      <div className="agen-wrap">
        <AgenSidebar />
        <div className="agen-main">
          <AgenTopbar />
          <div className="agen-content">
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
