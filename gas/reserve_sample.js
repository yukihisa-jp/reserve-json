
/**
 * Reserve JSON
 * Google Apps Script sample
 *
 * 最短予約可能日と受付可能なサービス・担当者を判定し、
 * JSON-LD形式で出力するサンプルである。
 */

const CONFIG = {
  timeZone: "Asia/Tokyo",
  cutoffHour: 19,

  business: {
    id: "https://example.org/#business",
    name: "Business"
  },

  reservationUrl: "https://example.org/reservation",
  phoneNumber: "000-0000-0000"
};

// 曜日ごとの受付可能サービスと担当者
const WEEKLY_SCHEDULE = {
  0: [
    { service: "Service-A", providers: ["Person-1", "Person-2"] },
    { service: "Service-B", providers: ["Person-1"] },
    { service: "Service-C", providers: ["Person-2"] },
    { service: "Service-D", providers: ["Person-2"] }
  ],
  1: [
    { service: "Service-B", providers: ["Person-1"] }
  ],
  2: [],
  3: [
    { service: "Service-B", providers: ["Person-1"] }
  ],
  4: [
    { service: "Service-B", providers: ["Person-1"] }
  ],
  5: [
    { service: "Service-A", providers: ["Person-1", "Person-2"] },
    { service: "Service-B", providers: ["Person-1"] },
    { service: "Service-C", providers: ["Person-2"] },
    { service: "Service-D", providers: ["Person-2"] }
  ],
  6: [
    { service: "Service-A", providers: ["Person-1", "Person-2"] },
    { service: "Service-B", providers: ["Person-1"] },
    { service: "Service-C", providers: ["Person-2"] },
    { service: "Service-D", providers: ["Person-2"] }
  ]
};

// 日付を日本標準時で取得する
function getJstDate() {
  const now = new Date();

  return Utilities.formatDate(
    now,
    CONFIG.timeZone,
    "yyyy-MM-dd"
  );
}

// 日本標準時の現在時刻を取得する
function getJstDateTime() {
  return Utilities.formatDate(
    new Date(),
    CONFIG.timeZone,
    "yyyy-MM-dd'T'HH:mm:ssXXX"
  );
}

// 日付に日数を加算する
function addDays(dateString, days) {
  const parts = dateString.split("-").map(Number);

  const date = new Date(Date.UTC(
    parts[0],
    parts[1] - 1,
    parts[2] + days
  ));

  return Utilities.formatDate(
    date,
    "UTC",
    "yyyy-MM-dd"
  );
}

// 曜日を取得する（日曜日=0、月曜日=1）
function getDayOfWeek(dateString) {
  const parts = dateString.split("-").map(Number);

  return new Date(Date.UTC(
    parts[0],
    parts[1] - 1,
    parts[2]
  )).getUTCDay();
}

// 最短予約可能日を判定する
function getEarliestReservationDate() {
  const currentDate = getJstDate();

  const currentHour = Number(
    Utilities.formatDate(
      new Date(),
      CONFIG.timeZone,
      "H"
    )
  );

  // 19時より前は翌日、19時以降は翌々日
  let candidateDate = addDays(
    currentDate,
    currentHour < CONFIG.cutoffHour ? 1 : 2
  );

  // 火曜日が定休日の場合は水曜日に繰り下げる
  if (getDayOfWeek(candidateDate) === 2) {
    candidateDate = addDays(candidateDate, 1);
  }

  return candidateDate;
}

// 担当者のJSON-LDを生成する
function createPerson(personName) {
  const personId = personName === "Person-1"
    ? "https://example.org/#person-1"
    : "https://example.org/#person-2";

  return {
    "@type": "Person",
    "@id": personId,
    "name": personName
  };
}

// サービスのJSON-LDを生成する
function createService(serviceName) {
  return {
    "@type": "Service",
    "@id": "https://example.org/#" +
      serviceName.toLowerCase(),
    "name": serviceName
  };
}

// JSON-LDを生成する
function createReservationJsonLd() {
  const judgmentDateTime = getJstDateTime();
  const earliestDate = getEarliestReservationDate();

  const weekday = getDayOfWeek(earliestDate);
  const availableServices = WEEKLY_SCHEDULE[weekday] || [];

  const offers = availableServices.map(function(item) {
    return {
      "@type": "Offer",
      "@id": "https://example.org/#offer-" +
        item.service.toLowerCase(),

      "offeredBy": {
        "@id": CONFIG.business.id
      },

      "itemOffered": createService(item.service),

      "provider": item.providers.map(function(person) {
        return createPerson(person);
      }),

      "availabilityStarts": earliestDate,

      "url": CONFIG.reservationUrl,

      "potentialAction": [
        {
          "@type": "ReserveAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": CONFIG.reservationUrl
          }
        },
        {
          "@type": "ReserveAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": "tel:" + CONFIG.phoneNumber
          }
        }
      ],

      "validFrom": judgmentDateTime,

      "description":
        "判定日時：" + judgmentDateTime +
        "。最短予約可能日：" + earliestDate +
        "。受付可能なサービス：" + item.service +
        "。担当者：" + item.providers.join("、") + "。"
    };
  });

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LocalBusiness",
        "@id": CONFIG.business.id,
        "name": CONFIG.business.name
      }
    ].concat(offers)
  };
}

// ウェブアプリへのアクセス時に実行する
function doGet() {
  const jsonLd = createReservationJsonLd();

  return ContentService
    .createTextOutput(JSON.stringify(jsonLd, null, 2))
    .setMimeType(ContentService.MimeType.JSON);
}
