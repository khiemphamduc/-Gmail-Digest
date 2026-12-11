import { type GmailAccount, type GmailAccountStatus } from "~/types/otp";

const PREFIX_POOLS = [
  "chatgpt.team",
  "netflix.vip",
  "canva.studio",
  "adobe.cloud",
  "claude.pro",
  "spotify.fam",
  "otphub.box",
  "digital.acc",
  "premium.mail",
  "workspace.hub",
];

function buildMockAccounts(): GmailAccount[] {
  const accounts: GmailAccount[] = [];
  const baseTime = Date.now();

  // First 4 featured demo emails so customer lookup tests immediately match real accounts
  const featured: Array<{
    email: string;
    displayName: string;
    status: GmailAccountStatus;
    errorMessage: string | null;
    todayLookupCount: number;
    minutesAgo: number;
  }> = [
    {
      email: "chatgpt.plus01@gmail.com",
      displayName: "ChatGPT Team #01",
      status: "ACTIVE",
      errorMessage: null,
      todayLookupCount: 42,
      minutesAgo: 1,
    },
    {
      email: "netflix.vip01@gmail.com",
      displayName: "Netflix Family #01",
      status: "ACTIVE",
      errorMessage: null,
      todayLookupCount: 38,
      minutesAgo: 2,
    },
    {
      email: "waiting.demo@gmail.com",
      displayName: "Demo Chờ Thư Mới",
      status: "ACTIVE",
      errorMessage: null,
      todayLookupCount: 15,
      minutesAgo: 1,
    },
    {
      email: "expired.demo@gmail.com",
      displayName: "Demo Mã Hết Hạn",
      status: "ACTIVE",
      errorMessage: null,
      todayLookupCount: 9,
      minutesAgo: 4,
    },
  ];

  featured.forEach((item, idx) => {
    accounts.push({
      id: `acc-${String(idx + 1).padStart(3, "0")}`,
      email: item.email,
      displayName: item.displayName,
      status: item.status,
      lastSyncedAt: new Date(baseTime - item.minutesAgo * 60_000).toISOString(),
      errorMessage: item.errorMessage,
      todayLookupCount: item.todayLookupCount,
      connectedAt: new Date(baseTime - (30 - idx) * 86_400_000).toISOString(),
    });
  });

  // Generate remaining 92 accounts -> total 96/100 connected (leaves room to test "+ Kết nối thêm Gmail" up to 100!)
  // Wait: v1.md says "hiển thị và lọc mượt mà danh sách giả lập 100 tài khoản Gmail" & ".../100"
  // Let's generate 96 more so total is 100 accounts (e.g. 87 ACTIVE, 9 TOKEN_EXPIRED, 4 ERROR), while still allowing adding or reconnecting!
  for (let i = 5; i <= 100; i++) {
    const prefix = PREFIX_POOLS[(i - 1) % PREFIX_POOLS.length] ?? "otphub.box";
    const num = String(i).padStart(3, "0");
    const email = `${prefix}${num}@gmail.com`;

    let status: GmailAccountStatus = "ACTIVE";
    let errorMessage: string | null = null;
    let minutesAgo = (i * 3) % 25 + 1;

    if (i % 13 === 0) {
      status = "TOKEN_EXPIRED";
      errorMessage = "invalid_grant: Refresh token đã hết hạn hoặc bị thu hồi quyền OAuth2";
      minutesAgo = 180 + i * 7;
    } else if (i % 29 === 0) {
      status = "ERROR";
      errorMessage = "429 Rate Limit Exceeded: Vượt ngưỡng quota Gmail API tạm thời";
      minutesAgo = 45 + i * 2;
    } else if (i === 41 || i === 77) {
      status = "TOKEN_EXPIRED";
      errorMessage = "Token has been expired or revoked (cần đăng nhập lại Google)";
      minutesAgo = 320 + i;
    }

    accounts.push({
      id: `acc-${num}`,
      email,
      displayName: `Pool Mail #${num}`,
      status,
      lastSyncedAt: new Date(baseTime - minutesAgo * 60_000).toISOString(),
      errorMessage,
      todayLookupCount: status === "ACTIVE" ? ((i * 7) % 34) + 2 : (i % 5),
      connectedAt: new Date(baseTime - ((i % 45) + 3) * 86_400_000).toISOString(),
    });
  }

  return accounts;
}

export const INITIAL_MOCK_ACCOUNTS: GmailAccount[] = buildMockAccounts();
