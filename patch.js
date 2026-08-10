const fs = require('fs');
let code = fs.readFileSync('src/components/DashboardTab.tsx', 'utf8');

code = code.replace(
  /const activeOrdersCount = [^\n]+/,
  "const activeOrdersCount = orders.filter(o => !(o.status.includes('completed') && o.status.includes('paid') && !o.status.includes('unpaid'))).length"
);

code = code.replace(
  /const completedOrdersCount = [^\n]+/,
  "const completedOrdersCount = orders.filter(o => o.status.includes('completed') && o.status.includes('paid') && !o.status.includes('unpaid')).length"
);

fs.writeFileSync('src/components/DashboardTab.tsx', code);
