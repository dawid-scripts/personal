const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const time = (d: Date) => {
	const h = d.getHours();
	const m = String(d.getMinutes()).padStart(2, "0");
	return `${h % 12 || 12}:${m} ${h < 12 ? "am" : "pm"}`; // "5:46 pm"
};

export const dateToString = (value: number): string => {
	const date = new Date(value);
	const now = Date.now();
	const diff = now - value;

	if (diff < 1000 * 60) return "just now";
	if (diff < 1000 * 60 * 60) return `${Math.floor(diff / 60000)} min ago`;

	const startOfToday = new Date(now).setHours(0, 0, 0, 0);
	if (value >= startOfToday) return time(date); // "3:10 pm"

	const DAY = 1000 * 60 * 60 * 24;
	if (value >= startOfToday - 6 * DAY) {
		return `${DAYS[date.getDay()]} ${time(date)}`; // "Sun 5:46 pm"
	}

	const label = `${MONTHS[date.getMonth()]} ${date.getDate()}`; // "Nov 3"
	return date.getFullYear() === new Date(now).getFullYear()
		? label
		: `${label}, ${date.getFullYear()}`;
};
