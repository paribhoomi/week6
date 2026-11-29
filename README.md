```markdown
### 🌤️ Skyline — React Weather App

A responsive and accessible weather application built with `React` and `Vite`. `Skyline` provides current weather conditions, hourly forecasts, and daily forecasts with city search, unit conversion, responsive layouts, and resilient API handling.

The application was further optimized as part of `Week 6: Performance Optimization, Responsive Design, and Accessibility Enhancement`.

### ✨ Features

- 🌍 Search weather by city
- 🌡️ Current temperature and weather conditions
- 📅 7-day weather forecast
- ⏱️ 24-hour hourly forecast
- 📊 Accessible hourly weather chart
- 🔄 `Celsius` ↔ `Fahrenheit` conversion
- 💨 `km/h` ↔ `mph` conversion
- 🌙 Light and dark themes
- 📱 Responsive design for mobile, tablet, and desktop
- ⌨️ Full keyboard navigation
- ♿ `ARIA`-based accessible city search
- 🔊 Screen-reader-friendly weather information
- ⚡ Lazy-loaded forecast components
- 💾 API response caching
- 🔁 Automatic retry for transient API failures
- 🛑 Request cancellation with `AbortController`
- 📡 Graceful handling of network and API errors
- ♻️ Stale-data support during refresh
- 🎞️ Reduced-motion support

### 🛠️ Tech Stack

| Technology | Purpose |
| :--- | :--- |
| `React` | User interface |
| `Vite` | Development server and production build |
| `JavaScript` | Application logic |
| `CSS` | Responsive styling and accessibility |
| `Open-Meteo` | Geocoding and weather data |
| `Vitest` | Automated testing |
| `React Developer Tools` | Render-performance profiling |
| `Lighthouse` | Performance and accessibility auditing |

The application uses the `Open-Meteo` API and does not require an API key.

### 🏗️ Project Architecture

```text
src/
├── api/
│   ├── http.js              # Fetch wrapper, timeout, retry, cache
│   └── weather.js           # Weather API and response normalization
│
├── components/
│   ├── SearchBox.jsx        # Accessible city search
│   ├── Current.jsx          # Current weather
│   ├── HourlyChart.jsx      # Hourly forecast chart
│   ├── Daily.jsx            # Daily forecast
│   └── Status.jsx           # Loading and error states
│
├── hooks/
│   ├── useAsync.js          # Async request lifecycle
│   ├── useDebounce.js       # Search input debounce
│   └── useLocalStorage.js   # Persistent client-side state
│
├── utils/
│   ├── format.js            # Unit and time formatting
│   └── weatherCodes.js      # WMO weather-code mapping
│
├── App.jsx
└── styles.css

tests/
├── a11y.test.jsx
├── behaviour.test.jsx
├── http.test.js
├── performance.test.jsx
└── weather.test.js
```

The application follows a one-directional architecture:

```text
Components
    ↓
Custom Hooks
    ↓
API Layer
    ↓
Open-Meteo API
```

`React` components do not directly handle raw `HTTP` responses, while the API layer remains independent of `React`.

### 🌦️ Data Flow

`Skyline` uses two `Open-Meteo` API flows:

### 1. Geocoding

City names are sent to the geocoding endpoint while the user searches.

```text
User Input
    ↓
Debounce
    ↓
Geocoding API
    ↓
City Suggestions
```

### 2. Weather Forecast

After selecting a city, its latitude and longitude are used to request the forecast.

```text
Selected City
    ↓
Forecast API
    ↓
Current + Hourly + Daily Data
    ↓
Normalization
    ↓
React Components
```

Current, hourly, and daily weather data are requested together to avoid unnecessary network requests.

### ⚡ Performance Optimization

The `Week 6` implementation focused on reducing unnecessary work, improving loading behavior, and optimizing rendering.

### Code Splitting and Lazy Loading

Large forecast components are loaded only when required:

```javascript
const HourlyChart = lazy(loadChart);
const Daily = lazy(loadDaily);
```

They are rendered through `Suspense`:

```jsx
<Suspense fallback={<Skeleton />}>
  <HourlyChart />
  <Daily />
</Suspense>
```

This separates the forecast components from the initial `JavaScript` bundle.

### 🚀 Request Optimization

The application uses:

- Request caching
- Retry handling
- Exponential backoff
- Request cancellation
- Timeout handling
- Debounced city search
- Client-side unit conversion
- Combined forecast requests

Example retry delay:

```javascript
await sleep(400 * 2 ** i, signal);
```

This produces progressively longer delays between retry attempts.

### 💾 API Caching

Weather responses use a `TTL` cache to avoid unnecessary repeated requests.

This improves the experience when the same location is selected again and reduces duplicate API calls.

The application can also retain previous forecast data while a refresh is taking place.

### 🧠 Render Optimization

`React` rendering was optimized using:

- `React.memo`
- `useMemo`
- `useCallback`
- Component-level lazy loading

Memoized components include:

- `Current`
- `Daily`
- `Favorites`
- `HourlyChart`
- `SearchBox`
- `UpdatedAgo`

Derived chart calculations are memoized so they are not unnecessarily recomputed during unrelated renders.

The `UpdatedAgo` component also isolates its own timer so the entire dashboard does not need to re-render every time its displayed timestamp changes.

### 📱 Responsive Design

`Skyline` is designed to work across mobile, tablet, and desktop screen sizes.

Responsive behavior includes:

- Flexible `CSS` grids
- Mobile-specific layouts
- Responsive typography
- Responsive chart dimensions
- Reduced chart labels on narrow screens
- Minimum `44px` touch targets
- Horizontal chart scrolling where required
- Mobile-friendly search controls

The layout was tested across widths including approximately:

- `320px`
- `390px`
- `430px`
- `768px`
- `1280px`
- `1920px`

The application also supports increased text/zoom scenarios without introducing unnecessary horizontal overflow.

### ♿ Accessibility

Accessibility was a major focus of the `Week 6` implementation.

### Semantic HTML

The application uses semantic elements including:

- `<header>`
- `<nav>`
- `<main>`
- `<section>`
- `<footer>`
- `<ul>`
- `<li>`
- `<table>`
- `<caption>`
- `<dl>`

This provides meaningful document structure for assistive technologies.

### ⌨️ Keyboard Navigation

The application supports keyboard interaction for:

- City search
- Search suggestions
- City selection
- Escape-to-close behavior
- `Celsius`/`Fahrenheit` controls
- Theme controls
- Saved-location controls

Search suggestions support:

- `Arrow Up`
- `Arrow Down`
- `Enter`
- `Escape`

A skip link allows keyboard users to bypass repeated navigation and move directly to the forecast.

### 🔎 Accessible Search

The city search follows an `ARIA` combobox/listbox pattern.

Implemented attributes include:

- `role="combobox"`
- `aria-expanded`
- `aria-controls`
- `aria-activedescendant`
- `aria-autocomplete`

Suggestions use:

- `role="listbox"`
- `role="option"`
- `aria-selected`

This allows keyboard and screen-reader users to understand the search interaction.

### 🎯 Focus Visibility

Interactive controls provide a visible focus indicator using `:focus-visible`.

```css
:focus-visible {
  outline: 3px solid var(--warm);
  outline-offset: 2px;
}
```

### 👆 Touch Targets

Interactive controls use minimum touch-target dimensions:

```css
button,
.search input {
  min-height: 44px;
}
```

This improves usability on mobile and touch devices.

### 📊 Accessible Weather Chart

The visual hourly chart is accompanied by accessible textual weather information.

The chart data can be understood through structured information including:

- Time
- Temperature
- Rain probability
- Weather conditions

This ensures important forecast information is not dependent solely on the visual chart.

### ♿ Reduced Motion

Animations are reduced when the user has enabled reduced motion:

```css
@media (prefers-reduced-motion: reduce) {
  .sk {
    animation: none;
  }
}
```

### 🎨 Theme and Contrast Support

The application supports:

- Light theme
- Dark theme
- Keyboard-accessible theme controls
- Forced-colors scenarios
- Visible focus states

Accessibility testing achieved a `100/100` `Lighthouse` Accessibility score.

### 🧪 Testing

The project uses `Vitest` for automated testing.

Run:

```bash
npm test
```

Current automated test result:

```text
Test Files  5 passed (5)
Tests       26 passed (26)
```

### Test Categories

| Test File | Coverage |
| :--- | :--- |
| `a11y.test.jsx` | Accessibility behavior |
| `behaviour.test.jsx` | `UI` behavior |
| `http.test.js` | `HTTP`, retry, timeout, cache and abort behavior |
| `performance.test.jsx` | Performance-related behavior |
| `weather.test.js` | Weather data and normalization |

The tests cover areas including:

- API success handling
- `HTTP 4xx` errors
- `HTTP 5xx` retry behavior
- Network errors
- `JSON` parsing failures
- Cache hits
- Forced cache bypass
- Abort handling
- Weather-data normalization
- Unit conversion
- Weather-code mapping
- Accessibility behavior
- Search interactions

### 🔬 React Profiler Results

`React Developer Tools` Profiler was used during the `Celsius` → `Fahrenheit` interaction.

A selected profiler commit showed:

| Measurement | Result |
| :--- | :--- |
| Total render duration | `4.5 ms` |
| `HourlyChart (Memo)` | `2.1 ms` |
| `Daily (Memo)` | `0.5 ms` |
| Layout effects | `0.1 ms` |
| Passive effects | `<0.1 ms` |

The profiler confirmed that memoized forecast components were used during the interaction and that the selected commit completed with a low render duration.

### 📈 Lighthouse Results

`Lighthouse` testing was performed on both the development server and the optimized production build.

### Before — Development Build

```text
Performance:      60
Accessibility:   100
Best Practices:   96
SEO:               91

Key metrics:
FCP:         5.8 s
LCP:        10.8 s
TBT:           0 ms
CLS:              0
Speed Index:  5.8 s
```

### After — Production Build

```text
Performance:      99
Accessibility:   100
Best Practices:   96
SEO:               91

Key metrics:
FCP:         1.6 s
LCP:         1.7 s
TBT:           0 ms
CLS:              0
Speed Index:  1.6 s
```

### Comparison

| Metric | Development | Production |
| :--- | :--- | :--- |
| Performance | `60` | `99` |
| Accessibility | `100` | `100` |
| Best Practices | `96` | `96` |
| SEO | `91` | `91` |
| `FCP` | `5.8s` | `1.6s` |
| `LCP` | `10.8s` | `1.7s` |
| `TBT` | `0ms` | `0ms` |
| `CLS` | `0` | `0` |
| Speed Index | `5.8s` | `1.6s` |

The production build improved the `Lighthouse` Performance score by `39` points.

`FCP` improved by approximately `72%`, while `LCP` improved by approximately `84%`.

The comparison includes the difference between the development and optimized production builds. Therefore, the improvement should not be attributed exclusively to individual `React` optimizations; production bundling and removal of development tooling also contribute significantly.

### 🛡️ Error Handling

The API layer classifies failures into categories such as:

- `network`
- `timeout`
- `http`
- `parse`
- `AbortError`

Transient failures can be retried using exponential backoff, while non-retryable client errors are surfaced directly.

The application also distinguishes between:

- Initial loading failures
- Failed refreshes
- Search errors
- Empty search results
- Network failures
- Request cancellation

When refreshing existing weather data fails, previously loaded information can remain visible instead of unnecessarily replacing the entire page with an error screen.

### 📂 Important Files

| File | Purpose |
| :--- | :--- |
| `src/api/http.js` | `HTTP` requests, cache, retry and timeout handling |
| `src/api/weather.js` | Weather API integrations |
| `src/hooks/useAsync.js` | Async request lifecycles |
| `src/hooks/useDebounce.js` | Debounced search |
| `src/components/SearchBox.jsx` | Accessible city search |
| `src/components/HourlyChart.jsx` | Hourly forecast visualizations |
| `src/components/Daily.jsx` | Daily forecast |
| `src/utils/format.js` | Formatting and unit conversions |
| `src/utils/weatherCodes.js` | Weather-code interpretation |
| `tests/` | Automated `Vitest` tests |

### 🚀 Getting Started

### Prerequisites

Make sure `Node.js` and `npm` are installed.

Check:

```bash
node --version
npm --version
```

### Installation

Clone the repository and install dependencies:

```bash
npm install
```

### Development

Start the development server:

```bash
npm run dev
```

Then open the local `URL` shown by `Vite`.

### Run Tests

```bash
npm test
```

### Production Build

Create the optimized production build:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

For accurate `Lighthouse` performance testing, use the production preview rather than the development server.

### 🌐 API

`Skyline` uses `Open-Meteo` for weather and geocoding data.

The application does not require an API key.

Main services:

- Geocoding: `/v1/search`
- Forecast: `/v1/forecast`

Weather data is requested in metric units and converted client-side when the user switches between `Celsius`/`Fahrenheit` or `km/h`/`mph`.

### 🔐 Privacy

`Skyline` does not require user registration or an API key.

Weather data is requested from `Open-Meteo` based on the selected location.

No personal information is required to use the core weather functionality.

### ⚠️ Limitations

Current limitations include:

- Weather information depends on the availability of the `Open-Meteo` service.
- Forecast accuracy depends on the underlying weather model and location data.
- Development builds are substantially larger and slower than production builds.
- `Lighthouse` results can vary depending on browser, device emulation, network conditions, and server environment.

### 🔮 Future Improvements

Potential future enhancements include:

- More detailed precipitation and wind visualizations
- Air-quality information
- Additional weather data
- More extensive end-to-end testing
- Expanded component-level testing
- Improved offline support
- Additional location and forecast preferences

### 📊 Week 6 Outcome

The `Week 6` optimization work resulted in:

- `99/100` `Lighthouse` Performance on the production build
- `100/100` `Lighthouse` Accessibility
- `26/26` automated tests passing
- Lazy-loaded forecast components
- Memoized `React` components
- Optimized derived calculations
- API caching and retry handling
- Responsive layouts across mobile and desktop
- Keyboard-accessible interactions
- `ARIA`-based city search
- Screen-reader-friendly forecast information
- Reduced-motion support
- Improved loading and error states

### 👨‍💻 Project

`Skyline — React Weather App`

Built as a `ReactJS` project focused on modern frontend development, API integration, performance optimization, responsive design, and accessibility.

- Data: `Open-Meteo`
- Frontend: `React` + `Vite`
- Testing: `Vitest` + `React Developer Tools` + `Lighthouse`
```