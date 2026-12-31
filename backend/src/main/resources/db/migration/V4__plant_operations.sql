-- 知华科技（上海如静知华信息科技有限公司） · https://www.zhuatech.cn/ · 商业授权微信 zhuatech / zhuatech2
-- 叫号时分配作业位，转待出厂后等待登记出厂。
ALTER TABLE q_ticket ADD COLUMN station_no INT CHECK (station_no BETWEEN 1 AND 6);
ALTER TABLE q_ticket ADD COLUMN planned_end BIGINT;
CREATE INDEX station_phase ON q_ticket(service_key,station_no,phase);
ALTER TABLE q_ticket ADD COLUMN loaded_at BIGINT;
