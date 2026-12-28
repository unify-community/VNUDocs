// Tài liệu mẫu do nhóm VNUDocs tự viết để thử trình xem.
// Chương trình nhỏ: hàng đợi việc cần làm, việc có hạn gần nhất ra trước.
// Không lấy từ giáo trình, đề thi hay bài tập của môn học nào.

#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

struct Viec {
    std::string ten;
    int soNgayConLai;
};

class HangDoiViec {
public:
    bool rong() const { return viec_.empty(); }

    void them(Viec moi) {
        viec_.push_back(std::move(moi));
        dayLen(viec_.size() - 1);
    }

    // Lấy việc gấp nhất ra khỏi hàng đợi.
    Viec lay() {
        if (rong()) {
            throw std::out_of_range("Hàng đợi đang rỗng");
        }
        Viec gapNhat = viec_.front();
        viec_.front() = viec_.back();
        viec_.pop_back();
        dayXuong(0);
        return gapNhat;
    }

private:
    std::vector<Viec> viec_;

    bool gapHon(std::size_t a, std::size_t b) const {
        return viec_[a].soNgayConLai < viec_[b].soNgayConLai;
    }

    void dayLen(std::size_t i) {
        while (i > 0) {
            const std::size_t cha = (i - 1) / 2;
            if (!gapHon(i, cha)) {
                return;
            }
            std::swap(viec_[i], viec_[cha]);
            i = cha;
        }
    }

    void dayXuong(std::size_t i) {
        while (true) {
            const std::size_t trai = 2 * i + 1;
            const std::size_t phai = trai + 1;
            std::size_t gap = i;
            if (trai < viec_.size() && gapHon(trai, gap)) gap = trai;
            if (phai < viec_.size() && gapHon(phai, gap)) gap = phai;
            if (gap == i) {
                return;
            }
            std::swap(viec_[i], viec_[gap]);
            i = gap;
        }
    }
};

int main() {
    HangDoiViec hangDoi;
    hangDoi.them({"Viết báo cáo nhóm", 9});
    hangDoi.them({"Ôn lại ghi chú", 2});
    hangDoi.them({"Trả sách thư viện", 5});

    /*
     * In lần lượt từ việc gấp nhất.
     * Dòng dài dưới đây dùng để thử việc xuống dòng trên màn hình hẹp.
     */
    while (!hangDoi.rong()) {
        const Viec viec = hangDoi.lay();
        std::cout << "Còn " << viec.soNgayConLai << " ngày: " << viec.ten << " (việc này nên làm trước những việc có hạn xa hơn)" << '\n';
    }
    return 0;
}
