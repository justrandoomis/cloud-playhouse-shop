// A static illustrated sky shared by the shop and customer pages.
// Theme switching works through the same root class as the rest of the UI.
export default function CloudBackground() {
  return (
    <div aria-hidden="true" className="shop-sky">
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" className="hidden dark:block">
        <defs>
          <pattern id="sky-stars" width="380" height="285" patternUnits="userSpaceOnUse">
            <g fill="currentColor">
              <circle cx="32" cy="37" r="1" /><circle cx="135" cy="13" r=".85" />
              <circle cx="308" cy="87" r="1.4" /><circle cx="184" cy="164" r="1.2" />
              <circle cx="91" cy="260" r="1.1" /><circle cx="325" cy="232" r=".9" />
              <circle cx="16" cy="167" r=".7" /><circle cx="220" cy="92" r=".9" />
              <path d="M74 113q0 5 5 5-5 0-5 5 0-5-5-5 5 0 5-5" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#sky-stars)" />
      </svg>
    </div>
  );
}
