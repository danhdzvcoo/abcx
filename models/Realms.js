// 28 Cultivation Realms from Mortal to Heavenly Dao
const Realms = [
    // Mortal Realms (Phàm Giới)
    { name: "Phàm Nhân", baseExp: 0 },
    { name: "Luyện Thể", baseExp: 200 },
    { name: "Khai Linh", baseExp: 600 },

    // Foundation Realms (Cơ Sở)
    { name: "Luyện Khí", baseExp: 1200 },
    { name: "Trúc Cơ", baseExp: 2400 },
    { name: "Kim Đan", baseExp: 5400 },
    { name: "Nguyên Anh", baseExp: 11400 },
    { name: "Hóa Thần", baseExp: 23400 },
    { name: "Luyện Hư", baseExp: 47400 },
    { name: "Hợp Thể", baseExp: 95400 },
    { name: "Đại Thừa", baseExp: 191400 },
    { name: "Độ Kiếp", baseExp: 383400 },

    // Immortal Realms (Tiên Giới)
    { name: "Phi Thăng", baseExp: 767400 },
    { name: "Chân Tiên", baseExp: 1535400 },
    { name: "Kim Tiên", baseExp: 3071400 },
    { name: "Thái Ất Chân Tiên", baseExp: 6143400 },
    { name: "Đại La Kim Tiên", baseExp: 12287400 },

    // Saint Realms (Thánh Giới)
    { name: "Tiên Vương", baseExp: 24575400 },
    { name: "Tiên Đế", baseExp: 49151400 },
    { name: "Bán Thánh", baseExp: 98303400 },
    { name: "Chân Thánh", baseExp: 196607400 },
    { name: "Thánh Vương", baseExp: 393215400 },
    { name: "Thánh Đế", baseExp: 786431400 },

    // Emperor Realms (Đế Giới)
    { name: "Đế Quân", baseExp: 1572863400 },
    { name: "Tiên Tổ", baseExp: 3145727400 },
    { name: "Hỗn Độn Cảnh", baseExp: 6291455400 },
    { name: "Sáng Thế Giả", baseExp: 12582911400 },

    // Supreme Realm (Tối Cao)
    { name: "Thiên Đạo", baseExp: 25165823400 }
];

// Realm progression benefits
const RealmBenefits = {
    0: { powerMultiplier: 1.0, healthBonus: 0, spiritBonus: 0, attackBonus: 0, defenseBonus: 0 },
    1: { powerMultiplier: 1.2, healthBonus: 50, spiritBonus: 30, attackBonus: 25, defenseBonus: 20 },
    2: { powerMultiplier: 1.5, healthBonus: 100, spiritBonus: 60, attackBonus: 50, defenseBonus: 40 },
    3: { powerMultiplier: 2.0, healthBonus: 200, spiritBonus: 120, attackBonus: 100, defenseBonus: 80 },
    4: { powerMultiplier: 3.0, healthBonus: 400, spiritBonus: 240, attackBonus: 200, defenseBonus: 160 },
    5: { powerMultiplier: 5.0, healthBonus: 800, spiritBonus: 480, attackBonus: 400, defenseBonus: 320 },
    6: { powerMultiplier: 8.0, healthBonus: 1600, spiritBonus: 960, attackBonus: 800, defenseBonus: 640 },
    7: { powerMultiplier: 12.0, healthBonus: 3200, spiritBonus: 1920, attackBonus: 1600, defenseBonus: 1280 },
    8: { powerMultiplier: 18.0, healthBonus: 6400, spiritBonus: 3840, attackBonus: 3200, defenseBonus: 2560 },
    9: { powerMultiplier: 25.0, healthBonus: 12800, spiritBonus: 7680, attackBonus: 6400, defenseBonus: 5120 },
    10: { powerMultiplier: 35.0, healthBonus: 25600, spiritBonus: 15360, attackBonus: 12800, defenseBonus: 10240 },
    11: { powerMultiplier: 50.0, healthBonus: 51200, spiritBonus: 30720, attackBonus: 25600, defenseBonus: 20480 },
    12: { powerMultiplier: 70.0, healthBonus: 102400, spiritBonus: 61440, attackBonus: 51200, defenseBonus: 40960 },
    13: { powerMultiplier: 100.0, healthBonus: 204800, spiritBonus: 122880, attackBonus: 102400, defenseBonus: 81920 },
    14: { powerMultiplier: 150.0, healthBonus: 409600, spiritBonus: 245760, attackBonus: 204800, defenseBonus: 163840 },
    15: { powerMultiplier: 220.0, healthBonus: 819200, spiritBonus: 491520, attackBonus: 409600, defenseBonus: 327680 },
    16: { powerMultiplier: 320.0, healthBonus: 1638400, spiritBonus: 983040, attackBonus: 819200, defenseBonus: 655360 },
    17: { powerMultiplier: 450.0, healthBonus: 3276800, spiritBonus: 1966080, attackBonus: 1638400, defenseBonus: 1310720 },
    18: { powerMultiplier: 650.0, healthBonus: 6553600, spiritBonus: 3932160, attackBonus: 3276800, defenseBonus: 2621440 },
    19: { powerMultiplier: 900.0, healthBonus: 13107200, spiritBonus: 7864320, attackBonus: 6553600, defenseBonus: 5242880 },
    20: { powerMultiplier: 1300.0, healthBonus: 26214400, spiritBonus: 15728640, attackBonus: 13107200, defenseBonus: 10485760 },
    21: { powerMultiplier: 1800.0, healthBonus: 52428800, spiritBonus: 31457280, attackBonus: 26214400, defenseBonus: 20971520 },
    22: { powerMultiplier: 2500.0, healthBonus: 104857600, spiritBonus: 62914560, attackBonus: 52428800, defenseBonus: 41943040 },
    23: { powerMultiplier: 3500.0, healthBonus: 209715200, spiritBonus: 125829120, attackBonus: 104857600, defenseBonus: 83886080 },
    24: { powerMultiplier: 5000.0, healthBonus: 419430400, spiritBonus: 251658240, attackBonus: 209715200, defenseBonus: 167772160 },
    25: { powerMultiplier: 7000.0, healthBonus: 838860800, spiritBonus: 503316480, attackBonus: 419430400, defenseBonus: 335544320 },
    26: { powerMultiplier: 10000.0, healthBonus: 1677721600, spiritBonus: 1006632960, attackBonus: 838860800, defenseBonus: 671088640 },
    27: { powerMultiplier: 15000.0, healthBonus: 3355443200, spiritBonus: 2013265920, attackBonus: 1677721600, defenseBonus: 1342177280 }
};

// Realm descriptions and lore
const RealmDescriptions = {
    0: "Người phàm thường, chưa bước chân vào con đường tu luyện.",
    1: "Bắt đầu rèn luyện thể chất, tăng cường sức mạnh cơ thể.",
    2: "Khai mở linh căn, bước đầu cảm nhận được khí của trời đất.",
    3: "Luyện hóa khí trong cơ thể, tích tụ nội lực.",
    4: "Trúc lập cơ sở, xây dựng nền tảng vững chắc cho tu luyện.",
    5: "Kết tụ kim đan, tích tụ tinh hoa năng lượng.",
    6: "Nguyên anh thoát xác, linh hồn bắt đầu biến đổi.",
    7: "Hóa thần thành công, sức mạnh tăng vọt.",
    8: "Luyện hư hợp đạo, tiếp cận quy luật của vũ trụ.",
    9: "Hợp thể đại thành, con người và đạo pháp hòa hợp.",
    10: "Đại thừa cảnh giới, đạt đến đỉnh cao tu luyện phàm nhân.",
    11: "Vượt qua thiên kiếp, chính thức bước vào con đường trường sinh.",
    12: "Phi thăng thành tiên, rời bỏ phàm trần.",
    13: "Chân tiên cảnh giới, sống vĩnh hằng trong tiên giới.",
    14: "Kim tiên bất hoại, thể chất hoàn thiện tuyệt đối.",
    15: "Thái Ất Chân Tiên, nắm giữ một phần quyền năng tiên giới.",
    16: "Đại La Kim Tiên, thống lĩnh một vùng tiên cảnh.",
    17: "Tiên Vương cảnh giới, cai quản vô số chúng tiên.",
    18: "Tiên Đế chí tôn, quyền lực bao trùm toàn tiên giới.",
    19: "Bán Thánh thân phận, bước chân vào cửa thánh đạo.",
    20: "Chân Thánh viên mãn, sức mạnh không có giới hạn.",
    21: "Thánh Vương vô địch, thống trị vô số thế giới.",
    22: "Thánh Đế cực đỉnh, sức mạnh xuyên suốt thời gian.",
    23: "Đế Quân chí tôn, quyền năng vượt khỏi thời không.",
    24: "Tiên Tổ huyền thoại, sáng tạo ra các luật lệ vũ trụ.",
    25: "Hỗn Độn Cảnh giới, quay về trạng thái ban đầu của vũ trụ.",
    26: "Sáng Thế Giả, có thể tạo ra vũ trụ mới.",
    27: "Thiên Đạo hóa thân, hòa nhập với quy luật vũ trụ tối cao."
};

// Special abilities unlocked at each realm
const RealmAbilities = {
    3: ['Nội lực cơ bản', 'Tăng tốc độ hồi phục'],
    6: ['Kim đan thuật', 'Tạo pills cơ bản'],
    9: ['Bay trên không', 'Tốc độ di chuyển tăng'],
    12: ['Bất tử', 'Miễn nhiễm với độc'],
    15: ['Thao túng thời gian nhẹ', 'Teleportation'],
    18: ['Thao túng không gian', 'Tạo pocket dimension'],
    21: ['Sống sót sau khi bị tiêu diệt', 'Hồi sinh'],
    24: ['Tạo ra luật vật lý mới', 'Thao túng thực tại'],
    27: ['Omnipotence', 'Hòa nhập với Thiên Đạo']
};

module.exports = {
    Realms,
    RealmBenefits,
    RealmDescriptions,
    RealmAbilities
};
