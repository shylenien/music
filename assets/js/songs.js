// Khi deploy trực tiếp trên GitHub Pages hoặc chạy local, giữ nguyên "./assets/audio/".
// Nếu tách nhạc sang GitHub Releases, đổi thành:
// "https://github.com/<username>/<repo>/releases/download/<tag>/"
const AUDIO_BASE_URL = "./assets/audio/";
const COVER_BASE_URL = "./assets/img/covers/";

window.DEFAULT_COVER = `${COVER_BASE_URL}default-wizardrypro.jpg`;

window.SONG_LIST = [
  {
    name: "Ai yêu Bác Hồ Chí Minh hơn thiếu niên nhi đồng (Cover by Wizardrypro)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}ai-yeu-bac-ho-chi-minh-hon-thieu-nien-nhi-dong.mp3`,
  },
  {
    name: "Ba ngọn nến lung linh (Cover by Wizardrypro)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}ba-ngon-nen-lung-linh.mp3`,
  },
  {
    name: "Bàn tay mẹ (Cover by Wizardrypro)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}ban-tay-me.mp3`,
  },
  {
    name: "Beautiful In White (Cover by Wizardrypro)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}beautiful-in-white.mp3`,
    image: `${COVER_BASE_URL}beautiful-in-white.jpg`,
  },
  {
    name: "Cảm ơn con nhé (Về nhà đi con OST)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}cam-on-con-nhe.mp3`,
  },
  {
    name: "Chiếc bụng đói (Cover by Wizardrypro)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}chiec-bung-doi.mp3`,
    image: `${COVER_BASE_URL}chiec-bung-doi.jpg`,
  },
  {
    name: "Chiếc đèn ông sao (Cover by Wizardrypro)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}chiec-den-ong-sao.mp3`,
  },
  {
    name: "Có chàng trai viết lên cây (Phan Mạnh Quỳnh)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}co-chang-trai-viet-len-cay.mp3`,
  },
  {
    name: "Đường đến ngày vinh quang (Ban nhạc Bức Tường)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}duong-den-ngay-vinh-quang.mp3`,
  },
  {
    name: "Đường lên đỉnh núi (Tốp ca Đường lên đỉnh Olympia)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}duong-len-dinh-nui.mp3`,
  },
  {
    name: "Em là hoa hồng nhỏ - Trịnh Công Sơn",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}em-la-hoa-hong-nho.mp3`,
  },
  {
    name: "Hơn Cả Yêu (Cover by Wizardrypro)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}hon-ca-yeu.mp3`,
  },
  {
    name: "Last Christmas (Cover by Wizardrypro)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}last-christmas.mp3`,
  },
  {
    name: "Mình cùng nhau đóng băng (Cover by Wizardrypro)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}minh-cung-nhau-dong-bang.mp3`,
    image: `${COVER_BASE_URL}minh-cung-nhau-dong-bang.jpg`,
  },
  {
    name: "Nhật kí của mẹ (Hiền Thục)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}nhat-ki-cua-me.mp3`,
  },
  {
    name: "Tháng tư là lời nói dối của em - Hà Anh Tuấn",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}thang-tu-la-loi-noi-doi-cua-em.mp3`,
  },
  {
    name: "Thằng cuội (Tôi thấy hoa vàng trên cỏ xanh OST)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}thang-cuoi.mp3`,
  },
  {
    name: "Tình yêu mặt trời (Cover by Wizardrypro)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}tinh-yeu-mat-troi.mp3`,
  },
  {
    name: "Viên đá nhỏ (Cover by Wizardrypro)",
    singer: "Wizardrypro",
    path: `${AUDIO_BASE_URL}vien-da-nho.mp3`,
  },
  {
    name: "Wind",
    singer: "Hiax ft. MinhT",
    path: `${AUDIO_BASE_URL}wind-hiax-ft-minht.mp3`,
    image: `${COVER_BASE_URL}wind-hiax.jpg`,
  },
];
