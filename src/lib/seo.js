// One source of truth for who this site is about, used for structured data and AI-readable summaries.
export const SITE = 'https://dhananjayan.com';

/** Full ISO 8601 datetime of this build, e.g. 2026-11-20T09:14:03.120Z */
export const MODIFIED = __BUILD_TIME__;

export const PERSON = {
	'@context': 'https://schema.org',
	'@type': 'Person',
	'@id': `${SITE}/#person`,
	name: 'Dhananjayan Sudhakar',
	alternateName: 'Dhananjayan',
	url: SITE,
	image: { '@type': 'ImageObject', url: `${SITE}/dhananjayan-sudhakar.jpg`, width: 600, height: 600, caption: 'Dhananjayan Sudhakar' },
	email: 'mailto:dev@dhananjayan.com',
	jobTitle: 'Senior SDE',
	description:
		'Software engineer at Zscaler working on browser, endpoint and AI security: the Zero Trust Browser and Endpoint AI Security. IIT Tirupati computer science graduate.',
	worksFor: { '@type': 'Organization', name: 'Zscaler', url: 'https://www.zscaler.com' },
	homeLocation: { '@type': 'Place', name: 'Chennai, Tamil Nadu, India' },
	alumniOf: { '@type': 'CollegeOrUniversity', name: 'Indian Institute of Technology Tirupati', url: 'https://www.iittp.ac.in' },
	knowsAbout: ['Browser security', 'Endpoint security', 'AI security', 'Zero trust', 'Chromium', 'Rust', 'Go', 'Python', 'C++', 'DPDK', '5G core networks', 'Model Context Protocol'],
	sameAs: [
		'https://www.linkedin.com/in/dhananjayan-sudhakar',
		'https://github.com/CS21B043',
		'https://pypi.org/project/dhananjayan/',
		'https://www.npmjs.com/package/dhananjayan',
		'https://dhananjayansudhakar.medium.com',
		'https://github.com/SDhananjayan',
		'https://www.kaggle.com/sdhananjayan',
		'https://x.com/cs21b043',
		'https://www.youtube.com/channel/UCjJBTzVLtJUxT6G3Xal84Mg'
	]
};

export const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;
