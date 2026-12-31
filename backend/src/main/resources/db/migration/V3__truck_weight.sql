-- 知华科技（上海如静知华信息科技有限公司） · https://www.zhuatech.cn/ · 商业授权微信 zhuatech / zhuatech2
-- 每张排队单仅登记一辆车，车牌和运单留在受权限保护的队列快照中。
ALTER TABLE q_ticket ADD COLUMN weight_kg INT NOT NULL CHECK(weight_kg BETWEEN 1 AND 99999);
-- 预约等待时长以到访日零点和实际取号时间中较晚者为起点。
ALTER TABLE q_ticket ADD COLUMN wait_from BIGINT;
UPDATE q_ticket SET wait_from=issued WHERE wait_from IS NULL;
CREATE INDEX ticket_gate_day ON q_ticket(service_key,visit_day,phase);
