CREATE TABLE hud_usps_county(
    zip VARCHAR(5),
    tract VARCHAR(11),
    res_ratio DOUBLE,
    bus_ratio DOUBLE,
    oth_ratio DOUBLE,
    tot_ratio DOUBLE,
    usps_type VARCHAR(1),
    state VARCHAR(2),
    county VARCHAR(3),
    countyname VARCHAR(64),
    stpo_name VARCHAR(2),
    year SMALLINT
);