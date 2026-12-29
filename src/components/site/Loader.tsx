// Brand loader. Shows once per browser session, on the first page only, and
// clears itself with CSS, so it can never hold the page back or get stuck.
const once =
  "try{sessionStorage.msSeen?document.documentElement.dataset.seen='1':sessionStorage.msSeen='1'}catch(e){document.documentElement.dataset.seen='1'}";

export function Loader() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: once }} />
      <div className="site-loader" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-20 w-20" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path
            pathLength="1"
            d="M12 2.5 4 6v6c0 5.1 3.4 8.9 8 9.5 4.6-.6 8-4.4 8-9.5V6l-8-3.5Z"
            stroke="var(--color-brand-400)"
            strokeWidth="1.3"
          />
          <path pathLength="1" d="m8.5 12.2 2.4 2.4 4.6-4.9" stroke="var(--color-signal-400)" strokeWidth="1.8" />
        </svg>
      </div>
    </>
  );
}
